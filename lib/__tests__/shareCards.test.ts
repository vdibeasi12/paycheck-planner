// lib/__tests__/shareCards.test.ts
//
// Dec 2 2026. The share card must say exactly what the calculator said, and
// the image endpoint must refuse anything that is not a valid set of numbers.
//
// Run with: npx tsx lib/__tests__/shareCards.test.ts

import {
  debtPayoffCard,
  savingsGoalCard,
  cardFromQuery,
  shareQuery,
  durationLabel,
  monthLabelAfter,
  parseMonthKey,
  shareText,
} from "../shareCards"
import { simulateDebtPayoff } from "../debtPayoffSimple"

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

const dec2026 = { year: 2026, month: 11 }

// 1. Debt payoff: $5,000 at 22% with $200 a month is 34 months and about
// $1,750 of interest -- the same figures the TikTok caption uses.
{
  const r = simulateDebtPayoff(5000, 22, 200)
  check(r.months === 34, `5000/22/200 takes 34 months (got ${r.months})`)
  const c = debtPayoffCard({ balance: 5000, apr: 22, payment: 200, start: dec2026 })
  check(!!c, "card built")
  check(c?.headline === "October 2029", `debt-free October 2029 (got ${c?.headline})`)
  check(c?.lines[0] === "$5,000 at 22% APR", `balance line (got ${c?.lines[0]})`)
  check(c?.lines[1] === "$200 a month for 2 years 10 months", `payment line (got ${c?.lines[1]})`)
  check(c?.lines[2] === `Total interest: $${Math.round(r.totalInterest).toLocaleString("en-US")}`, "interest line matches the simulation")
  check(Math.abs(r.totalInterest - 1750) < 25, `interest about $1,750 (got ${r.totalInterest.toFixed(2)})`)
}

// 2. Debt payoff refusals.
check(debtPayoffCard({ balance: 5000, apr: 24, payment: 50, start: dec2026 }) === null, "payment below interest: no card")
check(debtPayoffCard({ balance: 0, apr: 22, payment: 200, start: dec2026 }) === null, "zero balance: no card")
check(debtPayoffCard({ balance: 5000, apr: 150, payment: 200, start: dec2026 }) === null, "APR over 100: no card")
check(debtPayoffCard({ balance: 5e9, apr: 22, payment: 200, start: dec2026 }) === null, "absurd balance: no card")

// 3. Savings goal: $3,000 at $150 a month from nothing is 20 months.
{
  const c = savingsGoalCard({ goal: 3000, saved: 0, monthly: 150, start: dec2026 })
  check(c?.headline === "August 2028", `goal reached August 2028 (got ${c?.headline})`)
  check(c?.lines.length === 2, "no 'already saved' line when nothing saved")
  const c2 = savingsGoalCard({ goal: 3000, saved: 600, monthly: 150, start: dec2026 })
  check(c2?.headline === "April 2028", `with $600 saved: 16 months -> April 2028 (got ${c2?.headline})`)
  check(c2?.lines[2] === "$600 already saved", "already saved line")
  check(savingsGoalCard({ goal: 3000, saved: 3000, monthly: 150, start: dec2026 }) === null, "already reached: no card")
}

// 4. Query round trip, and nothing but numbers gets through.
{
  const q = shareQuery("debt-payoff", { balance: 5000, apr: 22, payment: 200, start: "2026-12" })
  const c = cardFromQuery(new URLSearchParams(q))
  check(c?.headline === "October 2029", "debt query round trip")
  const q2 = shareQuery("savings-goal", { goal: 3000, saved: 0, monthly: 150, start: "2026-12" })
  check(cardFromQuery(new URLSearchParams(q2))?.headline === "August 2028", "savings query round trip")
  check(cardFromQuery(new URLSearchParams("kind=debt-payoff&b=5000&r=22&p=<script>&t=2026-12")) === null, "non-number rejected")
  check(cardFromQuery(new URLSearchParams("kind=debt-payoff&b=5000&r=22&p=200&t=hello")) === null, "bad month rejected")
  check(cardFromQuery(new URLSearchParams("kind=other&b=1&t=2026-12")) === null, "unknown kind rejected")
  check(cardFromQuery(new URLSearchParams("kind=debt-payoff&b=5000&r=22&t=2026-12")) === null, "missing field rejected")
}

// 5. Labels.
check(durationLabel(1) === "1 month", "1 month")
check(durationLabel(12) === "1 year", "1 year")
check(durationLabel(25) === "2 years 1 month", "2 years 1 month")
check(monthLabelAfter({ year: 2026, month: 11 }, 1) === "January 2027", "rolls into next year")
check(parseMonthKey("2026-13") === null, "month 13 rejected")
{
  const c = debtPayoffCard({ balance: 5000, apr: 22, payment: 200, start: dec2026 })!
  check(shareText(c).startsWith("My debt-free date: October 2029."), "share text leads with the result")
  check(/^[\x20-\x7e]*$/.test(shareText(c)), "share text is plain ASCII")
}

console.log(`shareCards: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
