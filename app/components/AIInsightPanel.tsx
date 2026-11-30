"use client"

import { useState } from "react"
import { Sparkles, Loader2 } from "lucide-react"
import { aiJsonHeaders } from "@/lib/aiConsent"
import { useAiConsentPrompt } from "@/app/components/AiConsentPrompt"
import AiAnswerFlag from "@/app/components/AiAnswerFlag"

// Nov 30 2026 (Phase 4): the insight now comes from the same client file as
// the AI Money Assistant (Safe to Spend, Paycheck Shield, Plan Drift, debts),
// read on the server. Nothing is sent from here but the request itself, so it
// works with or without debts.
export default function AIInsightPanel() {
  const [advice, setAdvice] = useState<string | null>(null)
  // True only for a real insight from the AI, so a limit or error message
  // never gets a "flag this answer" control.
  const [fromAi, setFromAi] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  // Your numbers are sent to our AI provider, so ask first (Apple App Review
  // 5.1.2(i); see lib/aiConsent.ts). Same wording as the AI chat, which sends
  // the same summary.
  const { ensureConsent, prompt: consentPrompt } = useAiConsentPrompt(
    "a summary of the balances, income, bills, debts and goals you've entered in Paycheck Planner"
  )

  async function generate() {
    setErr(null)
    if (!(await ensureConsent())) return
    setLoading(true)
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: aiJsonHeaders(),
        body: JSON.stringify({}),
      })
      const data = await res.json().catch(() => ({}))
      setFromAi(res.ok && data?.aiGenerated === true && typeof data?.advice === "string")
      setAdvice(
        typeof data?.advice === "string"
          ? data.advice
          : "Unable to generate advice right now."
      )
    } catch {
      setErr("Couldn't reach the AI service. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      {advice ? (
        <div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-gray-200">
            {advice}
          </p>
          {fromAi && (
            <AiAnswerFlag
              key={advice}
              feature="AI dashboard insight"
              question="Dashboard insight from this account's numbers"
              answer={advice}
            />
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-400">
          Get a quick read on the one thing that matters most this pay period, from your own numbers.
        </p>
      )}
      {err && <p className="text-sm text-rose-400">{err}</p>}
      {consentPrompt}
      <button
        onClick={generate}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-green-600 disabled:opacity-50"
      >
        {loading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Sparkles size={16} />
        )}
        {advice ? "Regenerate insight" : "Generate insight"}
      </button>
    </div>
  )
}