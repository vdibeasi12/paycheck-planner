// lib/aiFeedback.ts
//
// Nov 30 2026. Lets a user flag an AI answer that looks wrong, so Vince can
// see what was asked and what the assistant said, and fix the prompt or the
// numbers behind it.
//
// Stored in the existing feedback table (no database change): type
// "feedback", sentiment "dislike" -- the same values FeedbackForm already
// writes, so it passes the table's checks and RLS, and it shows up in the
// admin feedback list with the thumbs-down icon. The message starts with
// "[AI flag]" so these rows are easy to pick out.
//
// The question and answer are trimmed so one flag can never store a whole
// conversation or the full financial summary sent to the AI.

import { supabase } from "@/lib/supabase/client"

export type AiFeature = "AI Money Assistant" | "AI dashboard insight"

const MAX_QUESTION = 600
const MAX_ANSWER = 1500
const MAX_REASON = 500

function clip(text: string, max: number): string {
  const t = (text || "").trim()
  return t.length > max ? t.slice(0, max) + " [...]" : t
}

export async function flagAiAnswer(input: {
  feature: AiFeature
  question: string
  answer: string
  reason?: string
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const { data: auth } = await supabase.auth.getUser()
    const user = auth?.user
    if (!user) return { ok: false, error: "Please sign in to flag an answer." }

    const reason = clip(input.reason || "", MAX_REASON)
    const message = [
      `[AI flag] ${input.feature}`,
      `What was wrong: ${reason || "(no reason given)"}`,
      `Question: ${clip(input.question, MAX_QUESTION) || "(none)"}`,
      `Answer: ${clip(input.answer, MAX_ANSWER)}`,
    ].join("\n")

    const { error } = await supabase.from("feedback").insert({
      user_id: user.id,
      email: user.email ?? null,
      type: "feedback",
      sentiment: "dislike",
      message,
    })
    if (error) return { ok: false, error: "Could not send that. Please try again." }
    return { ok: true }
  } catch {
    return { ok: false, error: "Could not send that. Please try again." }
  }
}
