// lib/reviewPrompt.ts
// Pure trigger logic for Task #23 (native in-app review prompt). Kept
// separate from lib/achievements.ts (badges) because this only ever needs
// a single yes/no answer, evaluated by app/components/ReviewPromptInit.tsx.
//
// "3 paycheck plans created" = 3+ rows in income (a user with a second job
// or a spouse's paycheck added counts too, same as anyone who just entered
// 3 pay sources). "A savings goal hit" = any financial_goals row reaching
// 100% funded -- the same current_amount >= target_amount check
// app/api/cron/savings-milestone uses for its 100% push notification.
//
// Dec 2 2026: added a third moment, "set up and came back." The first two
// are real wins but rare -- almost nobody has 3 income sources, and a goal
// takes months to fill -- so in practice the prompt was never shown and the
// Play listing still had zero ratings. A store rating is the cheapest
// conversion lever a new listing has, so the bar is now: the person has a
// working plan (at least one paycheck and at least two bills or debts, which
// is what it takes for Safe to Spend to show a real number), the account is
// at least 3 days old, and they opened the app again on a later day than
// the one they signed up on. That is someone who got value and returned,
// which is exactly who the stores' own guidance says to ask. It is still
// asked only once per account (profiles.review_prompt_shown_at), never at
// install, and never mid-setup.

export const REVIEW_MIN_ACCOUNT_AGE_DAYS = 3
export const REVIEW_MIN_OBLIGATIONS = 2

export type ReviewPromptStats = {
  incomeCount: number
  anyGoalCompleted: boolean
  // Bills plus debts on file. Optional so older callers keep compiling;
  // missing means "unknown," which never satisfies the returning-user rule.
  obligationCount?: number
  // Whole days since the account was created.
  accountAgeDays?: number
  // True when the person has been active on a later calendar day than the
  // day they signed up (profiles.last_active_date > signup date).
  returnedOnLaterDay?: boolean
}

export function isReturningUserWithPlan(s: ReviewPromptStats): boolean {
  return (
    s.incomeCount >= 1 &&
    (s.obligationCount ?? 0) >= REVIEW_MIN_OBLIGATIONS &&
    (s.accountAgeDays ?? 0) >= REVIEW_MIN_ACCOUNT_AGE_DAYS &&
    s.returnedOnLaterDay === true
  )
}

export function hasHitReviewMoment(s: ReviewPromptStats): boolean {
  return s.incomeCount >= 3 || s.anyGoalCompleted || isReturningUserWithPlan(s)
}

// Local calendar date (YYYY-MM-DD) of an ISO timestamp, the same shape
// profiles.last_active_date is stored in (see lib/activityStreak.ts).
export function localDateOf(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// Whole days between an ISO timestamp and now. Never negative.
export function accountAgeDays(createdAtISO: string, now: Date = new Date()): number {
  const created = new Date(createdAtISO)
  if (isNaN(created.getTime())) return 0
  return Math.max(0, Math.floor((now.getTime() - created.getTime()) / (24 * 60 * 60 * 1000)))
}
