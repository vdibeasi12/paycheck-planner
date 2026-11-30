// lib/aiConsent.ts
//
// Nov 30 2026. Permission to send personal data to the app's AI provider.
//
// Paycheck Planner uses Anthropic's Claude for five features: the AI chat,
// the dashboard's AI insight, photo capture of bills and paystubs
// (SmartCapture), and PDF statement import. Every one of them sends the
// user's own information to a third party. Apple's App Review Guideline
// 5.1.2(i) (Nov 2025) requires an app to clearly say where personal data is
// going when it is shared with a third-party AI, and to get explicit
// permission BEFORE sending it -- a privacy-policy paragraph alone is not
// enough, reviewers have been rejecting apps for exactly that.
//
// How it works:
//  - The user is asked once per device, in plain words, with Allow / Not now.
//    The answer is kept in localStorage (no database change needed).
//  - Every AI request then carries the header below. The four AI routes
//    refuse a request without it, so a screen that forgets to ask can never
//    quietly send data anyway -- the check lives on the server, not just in
//    the UI.
//  - The user can withdraw permission at any time (the AI chat page has a
//    "Stop sharing" link), which removes the stored answer.
//  - Each Allow and each Stop sharing is also recorded on the user's account
//    (Supabase auth user_metadata.ai_consent: the current answer, when, on
//    which page, plus the last 20 changes), so there is a dated record of
//    who agreed and when that does not depend on one device's storage.
//    No database change: user_metadata already exists on every account.

export const AI_CONSENT_HEADER = "x-pp-ai-consent"
export const AI_CONSENT_STORAGE_KEY = "pp:ai-consent:v1"
export const AI_PROVIDER_NAME = "Anthropic"

// The message every AI route returns when permission has not been given.
export const AI_CONSENT_REQUIRED_MESSAGE =
  "Please allow AI features first. Your information is only sent to our AI provider after you say yes."

// ---------- browser side ----------

export function hasAiConsent(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(AI_CONSENT_STORAGE_KEY) === "granted"
  } catch {
    return false
  }
}

// recordOnAccount: true when this is the user's own choice (they tapped
// Allow or Stop sharing). False when the app is only clearing a stale local
// answer, e.g. after the server said permission was missing.
export function setAiConsent(granted: boolean, recordOnAccount = false): void {
  if (typeof window === "undefined") return
  try {
    if (granted) {
      window.localStorage.setItem(AI_CONSENT_STORAGE_KEY, "granted")
    } else {
      window.localStorage.removeItem(AI_CONSENT_STORAGE_KEY)
    }
  } catch {
    // Storage blocked (private mode, some WebViews): the user is simply asked
    // again next time, which is the safe direction to fail in.
  }
  if (recordOnAccount) void recordAiConsentOnAccount(granted)
}

type AiConsentEntry = { granted: boolean; at: string; page: string }

const AI_CONSENT_HISTORY_MAX = 20

// Best effort: a failure here never blocks the user's choice, which is
// already in effect on this device.
async function recordAiConsentOnAccount(granted: boolean): Promise<void> {
  try {
    // Loaded only when needed, so the server routes that import this file
    // never pull in the browser Supabase client.
    const { supabase } = await import("@/lib/supabase/client")
    const { data } = await supabase.auth.getUser()
    const user = data?.user
    if (!user) return
    const previous = (user.user_metadata as Record<string, unknown> | undefined)?.ai_consent as
      | { history?: unknown }
      | undefined
    const history: AiConsentEntry[] = Array.isArray(previous?.history)
      ? (previous!.history as AiConsentEntry[]).slice(-(AI_CONSENT_HISTORY_MAX - 1))
      : []
    const entry: AiConsentEntry = {
      granted,
      at: new Date().toISOString(),
      page: window.location.pathname.slice(0, 100),
    }
    await supabase.auth.updateUser({
      data: {
        ai_consent: {
          granted,
          at: entry.at,
          page: entry.page,
          provider: AI_PROVIDER_NAME,
          history: [...history, entry],
        },
      },
    })
  } catch {
    // Offline or signed out: nothing to record against.
  }
}

// Headers for a JSON POST to an AI route, including proof of consent.
export function aiJsonHeaders(): Record<string, string> {
  return { "Content-Type": "application/json", [AI_CONSENT_HEADER]: "1" }
}

// ---------- server side ----------

export function requestHasAiConsent(request: Request): boolean {
  return request.headers.get(AI_CONSENT_HEADER) === "1"
}
