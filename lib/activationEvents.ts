// lib/activationEvents.ts
// Jan 2 2027 (audit Phase 4, R9): activation tracking. Before this, the
// events table recorded signup, onboarding_completed, checkout and
// subscriptions, but nothing showed whether a new user ever saw their Safe
// to Spend number, finished each setup step, asked the AI, or saw an upgrade
// prompt. These are the names and allowed values, shared by the public
// /api/track route (which validates against them) and the admin funnel.
//
// No money figures, questions or bill names are ever recorded -- only which
// step or screen, and when.

// Recorded server-side.
export const FIRST_SAFE_TO_SPEND_VIEWED = "first_safe_to_spend_viewed"
export const AI_QUESTION_ASKED = "ai_question_asked"
export const AUTOPILOT_PLAN_APPROVED = "autopilot_plan_approved"

// Sent from the browser through /api/track (signed-in users only).
export const ONBOARDING_STEP_COMPLETED = "onboarding_step_completed"
export const UPGRADE_PROMPT_VIEWED = "upgrade_prompt_viewed"
export const UPGRADE_PROMPT_CLICKED = "upgrade_prompt_clicked"

// The four setup steps in app/welcome/page.tsx, in order.
export const ONBOARDING_STEPS = ["paycheck", "balance", "bills", "debts_goal"] as const
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]

export function isOnboardingStep(v: unknown): v is OnboardingStep {
  return typeof v === "string" && (ONBOARDING_STEPS as readonly string[]).includes(v)
}

// Where an upgrade prompt was shown: a short slug such as "debt_charts".
// Lowercase letters, digits and underscores only, so the admin breakdown
// can't be filled with arbitrary text.
export function cleanPlacement(v: unknown): string | null {
  if (typeof v !== "string") return null
  const s = v.trim().toLowerCase().slice(0, 40)
  return /^[a-z0-9_]+$/.test(s) ? s : null
}

// When these events started being recorded. The admin activation funnel
// only counts accounts created on or after this day, so older accounts
// (which could never have fired them) don't read as drop-off.
export const ACTIVATION_TRACKING_START = "2027-01-03"
