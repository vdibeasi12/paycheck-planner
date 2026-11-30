"use client"

// app/components/AiConsentPrompt.tsx
//
// Nov 30 2026. The one permission screen shown before any AI feature sends
// the user's information to our AI provider. See lib/aiConsent.ts for why it
// exists (Apple App Review Guideline 5.1.2(i)) and how the server enforces it.
//
// Two ways to use it:
//  - <AiConsentCard> on its own, when a whole screen waits on the answer
//    (the AI chat page).
//  - useAiConsentPrompt(), when an action should pause for the answer
//    (uploading a photo or a statement): `if (!(await ensureConsent())) return`
//    and render `prompt` somewhere near the button.

import { useCallback, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { ShieldCheck } from "lucide-react"
import { AI_PROVIDER_NAME, hasAiConsent, setAiConsent } from "@/lib/aiConsent"

export function AiConsentCard({
  whatIsSent,
  onAllow,
  onDecline,
}: {
  // Plain-language list of exactly what this feature sends.
  whatIsSent: string
  onAllow: () => void
  onDecline?: () => void
}) {
  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5" role="dialog" aria-labelledby="ai-consent-title">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
          <ShieldCheck size={18} />
        </span>
        <div className="min-w-0 space-y-2">
          <p id="ai-consent-title" className="font-semibold text-primary">
            Allow AI features to use your information?
          </p>
          <p className="text-sm text-secondary">
            To answer you, this feature sends {whatIsSent} to {AI_PROVIDER_NAME}, the company that provides our AI
            (Claude). Nothing is sent until you choose Allow. Under {AI_PROVIDER_NAME}&apos;s commercial terms your
            data is not used to train its models.
          </p>
          <p className="text-xs text-muted">
            You can stop sharing at any time from the AI Chat page. Details are in our{" "}
            <Link href="/privacy" className="underline hover:text-primary">
              Privacy Policy
            </Link>
            .
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onAllow}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-400"
            >
              Allow
            </button>
            {onDecline && (
              <button
                type="button"
                onClick={onDecline}
                className="rounded-lg border border-default px-4 py-2 text-sm font-medium text-secondary transition hover:text-primary"
              >
                Not now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function useAiConsentPrompt(whatIsSent: string): {
  ensureConsent: () => Promise<boolean>
  prompt: ReactNode
} {
  const [pending, setPending] = useState(false)
  const resolver = useRef<((ok: boolean) => void) | null>(null)

  const finish = useCallback((ok: boolean) => {
    if (ok) setAiConsent(true, true)
    setPending(false)
    const r = resolver.current
    resolver.current = null
    r?.(ok)
  }, [])

  const ensureConsent = useCallback((): Promise<boolean> => {
    if (hasAiConsent()) return Promise.resolve(true)
    // A second click while already asking answers the first question "no"
    // rather than leaving a promise that never settles.
    resolver.current?.(false)
    setPending(true)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const prompt = pending ? (
    <AiConsentCard whatIsSent={whatIsSent} onAllow={() => finish(true)} onDecline={() => finish(false)} />
  ) : null

  return { ensureConsent, prompt }
}
