"use client"

// app/components/WhatsNewBanner.tsx
//
// Nov 30 2026. A one-time "New" banner at the top of the Dashboard for the
// newest entry in lib/whatsNew.ts. Dismissing it remembers that entry's id on
// this device, so it stays gone until the next release is added. Renders
// nothing until mounted (the dismissal lives in localStorage), so the server
// and browser never disagree about what is on screen.

import { useEffect, useState } from "react"
import Link from "next/link"
import { Sparkles, X } from "lucide-react"
import { LATEST_WHATS_NEW } from "@/lib/whatsNew"

const STORAGE_KEY = "pp:whats-new-dismissed"

export default function WhatsNewBanner() {
  const [show, setShow] = useState(false)
  const entry = LATEST_WHATS_NEW

  useEffect(() => {
    try {
      setShow(window.localStorage.getItem(STORAGE_KEY) !== entry.id)
    } catch {
      setShow(true)
    }
  }, [entry.id])

  if (!show) return null

  function dismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY, entry.id)
    } catch {
      // Storage blocked: the banner simply comes back next visit.
    }
    setShow(false)
  }

  return (
    <div
      className="relative rounded-2xl border border-fuchsia-500/30 bg-gradient-to-r from-fuchsia-500/15 via-violet-500/10 to-sky-500/10 p-4 pr-12 sm:p-5 sm:pr-12"
      role="region"
      aria-label="What's new"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="absolute right-3 top-3 rounded-lg p-1.5 text-muted transition hover:bg-white/10 hover:text-primary"
      >
        <X size={16} />
      </button>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/20 text-fuchsia-400">
          <Sparkles size={18} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-fuchsia-400">
            New{entry.plan ? ` \u00b7 ${entry.plan}` : ""}
          </p>
          <p className="mt-0.5 font-semibold text-primary">{entry.title}</p>
          <p className="mt-1 text-sm text-secondary">{entry.summary}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {entry.link && (
              <Link
                href={entry.link.href}
                onClick={dismiss}
                className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-sm font-semibold text-black transition hover:bg-emerald-400"
              >
                {entry.link.label}
              </Link>
            )}
            <Link href="/whats-new" className="text-sm font-medium text-secondary underline hover:text-primary">
              See everything that&apos;s new
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
