"use client"

// app/components/AiAnswerFlag.tsx
//
// Nov 30 2026. A small "Not right? Flag it" control under an AI answer.
// Opens an optional "what was wrong" box, then records the question and the
// answer for review (lib/aiFeedback.ts). Says plainly what is sent and to
// whom before the user sends it.

import { useId, useState } from "react"
import { ThumbsDown, CheckCircle2, Loader2 } from "lucide-react"
import { flagAiAnswer, type AiFeature } from "@/lib/aiFeedback"

export default function AiAnswerFlag({
  feature,
  question,
  answer,
}: {
  feature: AiFeature
  question: string
  answer: string
}) {
  const fieldId = useId()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState("")

  async function send() {
    setStatus("sending")
    setErrorMsg("")
    const result = await flagAiAnswer({ feature, question, answer, reason })
    if (result.ok) {
      setStatus("done")
      setOpen(false)
    } else {
      setStatus("error")
      setErrorMsg(result.error || "Could not send that. Please try again.")
    }
  }

  if (status === "done") {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
        <CheckCircle2 size={13} className="text-emerald-500" />
        Thanks. Sent to the Paycheck Planner team for review.
      </p>
    )
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-rose-400"
        aria-label="Flag this answer as wrong"
      >
        <ThumbsDown size={13} />
        Not right? Flag it
      </button>
    )
  }

  return (
    <div className="mt-3 space-y-2 rounded-xl border border-default bg-surface p-3">
      <label className="block text-xs font-medium text-secondary" htmlFor={fieldId}>
        What was wrong? (optional)
      </label>
      <textarea
        id={fieldId}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={2}
        maxLength={500}
        placeholder="For example: the balance it used is out of date"
        className="w-full resize-none rounded-lg border border-default bg-surface-alt px-3 py-2 text-sm text-primary placeholder:text-muted focus:border-emerald-500 focus:outline-none"
      />
      <p className="text-xs text-muted">
        Your question and this answer are sent to the Paycheck Planner team so we can fix it.
      </p>
      {status === "error" && <p className="text-xs text-rose-400">{errorMsg}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void send()}
          disabled={status === "sending"}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50"
        >
          {status === "sending" ? <Loader2 size={13} className="animate-spin" /> : <ThumbsDown size={13} />}
          Send flag
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            setStatus("idle")
          }}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-secondary transition hover:text-primary"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
