import type { Metadata } from "next"
import Link from "next/link"
import { Sparkles } from "lucide-react"
import { WHATS_NEW, formatWhatsNewDate } from "@/lib/whatsNew"

// app/whats-new/page.tsx
//
// Nov 30 2026. Release notes for customers, newest first, from
// lib/whatsNew.ts. Public on purpose: it also tells prospective customers the
// app is actively improving. Linked from the Dashboard banner and the footer.

export const metadata: Metadata = {
  title: "What's New - Paycheck Planner",
  description: "The latest features and improvements in Paycheck Planner.",
  alternates: { canonical: "/whats-new" },
}

export default function WhatsNewPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-400">
          <Sparkles size={20} />
        </span>
        <div>
          <h1 className="text-3xl font-bold text-primary">What&apos;s new</h1>
          <p className="mt-1 text-secondary">The latest improvements to Paycheck Planner.</p>
        </div>
      </div>

      <ol className="space-y-6">
        {WHATS_NEW.map((entry, i) => (
          <li key={entry.id} className="rounded-2xl border border-default bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <time dateTime={entry.date} className="font-medium text-muted">
                {formatWhatsNewDate(entry.date)}
              </time>
              {i === 0 && (
                <span className="rounded-full bg-fuchsia-500/15 px-2 py-0.5 font-semibold text-fuchsia-400">Latest</span>
              )}
              {entry.plan && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-400">{entry.plan}</span>
              )}
            </div>
            <h2 className="mt-2 text-xl font-semibold text-primary">{entry.title}</h2>
            <p className="mt-2 text-secondary">{entry.summary}</p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-secondary">
              {entry.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {entry.link && (
              <Link
                href={entry.link.href}
                className="mt-4 inline-flex rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-400"
              >
                {entry.link.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
