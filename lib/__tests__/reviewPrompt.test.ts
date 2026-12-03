// lib/__tests__/reviewPrompt.test.ts
//
// Dec 2 2026. Pins when the native in-app review prompt is allowed to fire
// (lib/reviewPrompt.ts). The rule that matters most is the negative one:
// never during setup, never on day one, never for someone who has not come
// back -- a review asked for too early is a low rating.
//
// Run with: npx tsx lib/__tests__/reviewPrompt.test.ts

import { hasHitReviewMoment, isReturningUserWithPlan, accountAgeDays, localDateOf } from "../reviewPrompt"

let passed = 0
let failed = 0

function check(cond: boolean, label: string) {
  if (cond) {
    passed++
  } else {
    failed++
    console.error(`FAIL: ${label}`)
  }
}

const ready = { incomeCount: 1, anyGoalCompleted: false, obligationCount: 2, accountAgeDays: 3, returnedOnLaterDay: true }

// 1. The original two moments still work on their own.
check(hasHitReviewMoment({ incomeCount: 3, anyGoalCompleted: false }), "3 income sources still triggers")
check(hasHitReviewMoment({ incomeCount: 0, anyGoalCompleted: true }), "a completed goal still triggers")
check(!hasHitReviewMoment({ incomeCount: 2, anyGoalCompleted: false }), "old callers with no new fields: 2 incomes alone does not trigger")

// 2. The new moment: a working plan plus a return visit.
check(hasHitReviewMoment(ready), "plan + 3 days + returned triggers")
check(isReturningUserWithPlan(ready), "isReturningUserWithPlan agrees")

// 3. Each condition is required.
check(!hasHitReviewMoment({ ...ready, incomeCount: 0 }), "no income: no prompt")
check(!hasHitReviewMoment({ ...ready, obligationCount: 1 }), "only one bill/debt: no prompt")
check(!hasHitReviewMoment({ ...ready, accountAgeDays: 2 }), "account under 3 days old: no prompt")
check(!hasHitReviewMoment({ ...ready, returnedOnLaterDay: false }), "never came back: no prompt")
check(!hasHitReviewMoment({ ...ready, returnedOnLaterDay: undefined }), "unknown return status: no prompt")

// 4. Helpers.
{
  const now = new Date(2026, 11, 10, 12, 0, 0)
  check(accountAgeDays(new Date(2026, 11, 7, 12, 0, 0).toISOString(), now) === 3, "accountAgeDays counts whole days")
  check(accountAgeDays(new Date(2026, 11, 7, 13, 0, 0).toISOString(), now) === 2, "accountAgeDays rounds down")
  check(accountAgeDays("not a date", now) === 0, "accountAgeDays handles a bad date")
  check(accountAgeDays(new Date(2026, 11, 12).toISOString(), now) === 0, "accountAgeDays never negative")
  check(localDateOf(new Date(2026, 0, 5, 23, 30).toISOString()) === "2026-01-05", "localDateOf uses the local calendar day")
}

console.log(`reviewPrompt: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
