// lib/__tests__/publicSafeToSpend.test.ts
//
// Dec 2 2026. The free Safe to Spend calculator (lib/publicSafeToSpend.ts)
// must give the same answer the app gives for the same plan. Every expected
// figure below was worked out by hand, walking the calendar day by day.
//
// Run with: npx tsx lib/__tests__/publicSafeToSpend.test.ts

import { computePublicSafeToSpend, previousPayday, buildPublicIncome } from "../publicSafeToSpend"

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

const today = new Date(2026, 11, 2) // Wed Dec 2 2026

const bills = [
  { name: "Rent", amount: 1100, dueDay: 1 },
  { name: "Phone", amount: 80, dueDay: 3 },
  { name: "Car", amount: 350, dueDay: 10 },
  { name: "Electric", amount: 120, dueDay: 15 },
]

// 1. Biweekly. Rent (Dec 1) is already out of today's balance. Dec 3 phone
// takes $1,200 to $1,120, the Dec 4 paycheck lifts it, and nothing later
// dips that low again. Safe to Spend = $1,120, tightest on Dec 3.
{
  const r = computePublicSafeToSpend({ balance: 1200, paycheck: 1650, frequency: "biweekly", nextPayday: "2026-12-04", bills, today })
  check(r.safeToSpend === 1120, `biweekly: safe to spend 1120 (got ${r.safeToSpend})`)
  check(r.lowestDate === "2026-12-03", `biweekly: tightest day Dec 3 (got ${r.lowestDate})`)
  check(r.nextPaycheckDate === "2026-12-04", `biweekly: next paycheck Dec 4 (got ${r.nextPaycheckDate})`)
  check(
    Math.abs(r.startingCash + r.incomeThroughLowest - r.outflowThroughLowest - r.safeToSpend) < 0.005,
    "biweekly: breakdown reproduces the headline"
  )
  const settled = r.timeline?.assumedSettled.map((s) => s.name) ?? []
  check(settled.includes("Rent"), "biweekly: rent due Dec 1 is treated as already paid, not subtracted again")
}

// 2. Shortfall. Same plan with $50: Dec 3 phone takes it to -$30.
{
  const r = computePublicSafeToSpend({ balance: 50, paycheck: 1650, frequency: "biweekly", nextPayday: "2026-12-04", bills, today })
  check(r.safeToSpend === -30, `shortfall: -30 (got ${r.safeToSpend})`)
}

// 3. Twice a month, 1st and 15th. $500 today, $1,500 rent on the 3rd -> -$1,000
// on Dec 3 before the Dec 15 paycheck.
{
  const r = computePublicSafeToSpend({
    balance: 500,
    paycheck: 2000,
    frequency: "semimonthly",
    nextPayday: "",
    semimonthlyDays: [1, 15],
    bills: [{ name: "Rent", amount: 1500, dueDay: 3 }],
    today,
  })
  check(r.safeToSpend === -1000, `semimonthly: -1000 (got ${r.safeToSpend})`)
  check(r.nextPaycheckDate === "2026-12-15", `semimonthly: next paycheck Dec 15 (got ${r.nextPaycheckDate})`)
}

// 4. Monthly on the 31st. $3,000 today, utilities $200 on the 20th -> $2,800
// on Dec 20; the Dec 31 paycheck arrives before January rent.
{
  const r = computePublicSafeToSpend({
    balance: 3000,
    paycheck: 4000,
    frequency: "monthly",
    nextPayday: "2026-12-31",
    bills: [
      { name: "Rent", amount: 1500, dueDay: 1 },
      { name: "Utilities", amount: 200, dueDay: 20 },
    ],
    today,
  })
  check(r.safeToSpend === 2800, `monthly: 2800 (got ${r.safeToSpend})`)
  check(r.nextPaycheckDate === "2026-12-31", `monthly on the 31st lands on Dec 31 (got ${r.nextPaycheckDate})`)
}

// 5. Anchor helpers.
check(previousPayday("2026-12-04", "biweekly") === "2026-11-20", "biweekly anchor is 14 days back")
check(previousPayday("2026-12-04", "weekly") === "2026-11-27", "weekly anchor is 7 days back")
check(previousPayday("2026-12-31", "monthly") === "2026-10-31", "monthly anchor keeps the 31st")
check(previousPayday("2027-01-15", "monthly") === "2026-12-15", "monthly anchor crosses the year")
check(previousPayday("2027-03-30", "monthly") === "2027-01-30", "monthly anchor skips February for the 30th")

// 6. No paycheck entered -> the engine's "no plan" state, never a number.
{
  const r = computePublicSafeToSpend({ balance: 900, paycheck: 0, frequency: "biweekly", nextPayday: "2026-12-04", bills, today })
  check(!r.hasIncome, "no paycheck: hasIncome false")
  check(buildPublicIncome({ balance: 0, paycheck: 100, frequency: "biweekly", nextPayday: "", bills: [] }, today).length === 0, "no payday: no income rows")
}

// 7. The worked example in the blog post "How Much Can I Spend Before
// Payday?" (lib/blog.ts, how-much-can-i-spend-before-payday). Jan 20 2027,
// $2,000, $1,650 biweekly next on Jan 26; phone $80 on the 25th, car $350 on
// the 28th, rent $1,400 on the 1st. Tightest day Feb 1 at $1,820.
{
  const r = computePublicSafeToSpend({
    balance: 2000,
    paycheck: 1650,
    frequency: "biweekly",
    nextPayday: "2027-01-26",
    bills: [
      { name: "Phone", amount: 80, dueDay: 25 },
      { name: "Car payment", amount: 350, dueDay: 28 },
      { name: "Rent", amount: 1400, dueDay: 1 },
    ],
    today: new Date(2027, 0, 20),
  })
  check(r.safeToSpend === 1820, `blog example: 1820 (got ${r.safeToSpend})`)
  check(r.lowestDate === "2027-02-01", `blog example: tightest day Feb 1 (got ${r.lowestDate})`)
  check(r.incomeThroughLowest === 1650 && r.outflowThroughLowest === 1830, "blog example: $2,000 + $1,650 - $1,830 = $1,820")
  const balances = (r.timeline?.events ?? []).slice(0, 5).map((e) => e.balanceAfter)
  check(JSON.stringify(balances) === JSON.stringify([1920, 3570, 3220, 1820, 3470]), `blog example table balances (got ${balances})`)
}

console.log(`publicSafeToSpend: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
