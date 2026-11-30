// lib/aiRateLimit.ts
//
// Nov 30 2026. One rate-limit check shared by every route that calls the AI
// provider (chat, ai insight, photo capture, statement import).
//
// Before this, each route did
//     const { data: underLimit } = await supabase.rpc(...)
//     if (underLimit === false) { ...429... }
// which only blocked on an explicit "false". If the RPC errored (database
// hiccup, function missing after a bad migration, network blip), data was
// null and the request went straight through to Anthropic with no limit at
// all -- the check failed OPEN, exactly when nothing else was watching.
//
// Now only an explicit "true" lets a request through. Anything else is
// either "limited" (the user is over their hourly allowance) or "error"
// (we could not tell), and the route refuses both. Failing closed costs a
// user a "try again in a few minutes" message; failing open could cost an
// unbounded Anthropic bill.

import type { SupabaseClient } from "@supabase/supabase-js"

export type AiRateLimitResult = "ok" | "limited" | "error"

// Shown when the limit check itself could not run.
export const AI_BRIEFLY_UNAVAILABLE_MESSAGE =
  "AI features are briefly unavailable. Please try again in a few minutes."

export async function checkAiRateLimit(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any, any, any>,
  bucket: string
): Promise<AiRateLimitResult> {
  try {
    const { data, error } = await supabase.rpc("check_and_increment_rate_limit", {
      p_bucket: bucket,
    })
    if (error) {
      console.error(`AI rate limit check failed (bucket ${bucket}):`, error.message)
      return "error"
    }
    if (data === true) return "ok"
    if (data === false) return "limited"
    console.error(`AI rate limit check returned an unexpected value (bucket ${bucket}):`, data)
    return "error"
  } catch (err) {
    console.error(`AI rate limit check threw (bucket ${bucket}):`, err)
    return "error"
  }
}
