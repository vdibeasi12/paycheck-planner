// lib/__tests__/homeSample.test.ts
//
// Nov 30 2026. The homepage's sample household (lib/homeSample.ts) must
// agree with itself everywhere it is shown, and its dates must be current
// for any visitor's date. Before this the hero, allocation bar and payoff
// section each typed their own numbers and they disagreed.
//
// Run with: npx tsx lib/__tests__/homeSample.test.ts

import {
  buildHomeSample,
  nextFriday,
  SAMPLE_BILLS,
  SAMPLE_DEBTS,
  SAMPLE_PAY_DAYS,
  SAMPLE_STARTING_DEBT,
} from "../homeSample"
import { simulate, monthLabel } from "../payoffSimulate"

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

const DAY = 24 * 60 * 60 * 1000

// 1. The paycheck splits exactly: bills + debt + savings + Safe to Spend.
{
  const s = buildHomeSample(new Date(2026, 10, 30))
  check(s.bills + s.debtPayment + s.savings + s.safeToSpend === s.paycheck, "paycheck = bills + debt + savings + Safe to Spend")
  check(s.bills === SAMPLE_BILLS.reduce((t, b) => t + b.amount, 0), "bills tile = sum of the sample bills")
  check(s.safeToSpend > 0, "Safe to Spend is positive")
  check(s.debtLeft === SAMPLE_DEBTS.reduce((t, d) => t + d.balance, 0), "debt left = sum of the sample debts")
  check(
    s.debtPaidPct === Math.round(((SAMPLE_STARTING_DEBT - s.debtLeft) / SAMPLE_STARTING_DEBT) * 100),
    "debt progress % matches the starting and current debt"
  )
  check(s.nextPaydayLabel === "Friday, December 4", "Nov 30 2026 -> next payday Friday, December 4")
  check(s.upcoming[0].name === "Rent" && s.upcoming[0].dateLabel === "Dec 7", "rent falls 3 days after payday")
}

// 2. For every day of a year: payday is the coming Friday, every bill falls
//    after it and before the next payday, and nothing throws.
{
  let allOk = true
  for (let i = 0; i < 366; i++) {
    const today = new Date(2026, 0, 1 + i)
    const s = buildHomeSample(today)
    const payday = s.nextPayday
    const gap = Math.round((payday.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / DAY)
    if (payday.getDay() !== 5 || gap < 1 || gap > 7) allOk = false
    for (const b of SAMPLE_BILLS) {
      if (b.offsetDays <= 0 || b.offsetDays >= SAMPLE_PAY_DAYS) allOk = false
    }
    if (s.upcoming.length !== SAMPLE_BILLS.length) allOk = false
  }
  check(allOk, "every day of 2026: payday is 1-7 days ahead on a Friday, bills fall inside the pay period")
  check(nextFriday(new Date(2026, 11, 4)).getDate() === 11, "on a Friday, the next payday is a week later")
}

// 3. The payoff figures are the app's own engine's figures, not typed in.
{
  const today = new Date(2026, 10, 30)
  const s = buildHomeSample(today)
  const start = new Date(2026, 10, 1)
  const extra = s.plan.monthlyDebtBudget - s.plan.minimumsTotal
  const cur = simulate(SAMPLE_DEBTS, "avalanche", 0, start, "rate")
  const plan = simulate(SAMPLE_DEBTS, "avalanche", extra, start, "rate")
  check(s.plan.currentPathDate === monthLabel(start, cur.months - 1), "current-path date = engine's debt-free month")
  check(s.plan.planDate === monthLabel(start, plan.months - 1), "plan date = engine's debt-free month")
  check(s.plan.monthsSooner === cur.months - plan.months, "months sooner = difference of the two engine runs")
  check(s.plan.interestSaved === Math.round(cur.totalInterest - plan.totalInterest), "interest saved = difference of engine interest")
  check(s.plan.monthsSooner > 0 && s.plan.interestSaved > 0, "the plan is actually faster and cheaper")
  check(s.plan.monthlyDebtBudget === Math.round((450 * 26) / 12), "monthly debt budget = $450 x 26 paychecks / 12")
  check(!cur.capped && !plan.capped && !cur.nonAmortizing, "both payoff runs finish")
}

// 4. Phase 2: Safe to Spend and Paycheck Shield come from the app's own
//    engines, and agree with the hero's simple split on every day of a year.
{
  let allOk = true
  let shieldOk = true
  for (let i = 0; i < 366; i++) {
    const s = buildHomeSample(new Date(2026, 0, 1 + i))
    if (s.safeToSpend !== s.paycheck - s.bills - s.debtPayment - s.savings) allOk = false
    const last = s.sts.events[s.sts.events.length - 1]
    if (!last || last.balanceAfter !== s.safeToSpend || !last.lowest) allOk = false
    if (s.sts.events.filter((e) => e.lowest).length !== 1) allOk = false
    if (s.shield.scenarios.length !== 5 || s.shield.score < 0 || s.shield.score > 100) shieldOk = false
  }
  check(allOk, "every day of 2026: the Safe to Spend engine gives paycheck - bills - debt - savings, and its tightest day is the last payment")
  check(shieldOk, "every day of 2026: Paycheck Shield returns a 0-100 score and the 5 shown scenarios")
  check(
    SAMPLE_DEBTS.reduce((t, d) => t + d.minimum_payment, 0) === 450,
    "the debt minimums add up to the $450 debt payment"
  )
  const s = buildHomeSample(new Date(2026, 10, 30))
  const repair = s.shield.scenarios.find((x) => x.label === "$750 car repair")
  check(repair?.verdict === "breaks", "a $750 repair breaks a plan with $570 Safe to Spend")
  const small = s.shield.scenarios.find((x) => x.label === "Unexpected $250 expense")
  check(small?.verdict !== "breaks", "a $250 surprise does not break it")
  check(s.sts.nextPaydayAfterLabel === "Fri, Dec 18", "the next paycheck after Dec 4 is Fri, Dec 18")
}

console.log(`homeSample: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
