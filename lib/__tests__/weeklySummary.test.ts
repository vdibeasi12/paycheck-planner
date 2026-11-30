// lib/__tests__/weeklySummary.test.ts
//
// Nov 30 2026 (Phase 4). The weekly progress email (lib/weeklySummary.ts)
// must say the same thing the app's pages say: Safe to Spend from the same
// pipeline, the Shield score the Paycheck Shield page shows, only bills and
// debts that really fall in the next 7 days, the debt-free date only for
// plans that include the payoff tools, and every projected figure labeled.
//
// Run with: npx tsx lib/__tests__/weeklySummary.test.ts

import { buildWeeklySummary, weeklySummaryHtml, weeklySummarySubject } from "../weeklySummary"
import { buildPaydayBrief, type PlanInputs } from "../paydayBrief"
import { computePlanResilience } from "../planResilience"
import { resolveStartingCash } from "../cashBalance"

let passed = 0
let failed = 0
function check(cond: boolean, label: string) {
  if (cond) passed++
  else {
    failed++
    console.error(`FAIL: ${label}`)
  }
}

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Math.round(n * 100) / 100)

const today = new Date(2026, 10, 29) // Sun, Nov 29 2026

function base(): PlanInputs {
  return {
    income: [{ name: "Job", amount: 2450, frequency: "biweekly", next_pay_date: "2026-12-04" }],
    bills: [
      { id: "b1", name: "Rent", amount: 1200, frequency: "monthly", due_date: 1 },
      { id: "b2", name: "Phone", amount: 68, frequency: "monthly", due_date: 12 },
    ],
    debts: [
      { id: "d1", name: "Visa", balance: 4000, interest_rate: 24.99, minimum_payment: 135, due_date: 3 },
      { id: "d2", name: "Car loan", balance: 9000, interest_rate: 6.4, minimum_payment: 255, due_date: 20 },
    ],
    goals: [
      { id: "g1", title: "Emergency fund", target_amount: 2000, current_amount: 500, status: "active" },
      { id: "g2", title: "Done goal", target_amount: 100, current_amount: 100, status: "completed" },
    ],
    cashAccounts: [{ id: "c1", kind: "checking", name: "Checking", balance: 1500, balance_as_of: "2026-11-28" } as any],
  }
}

// 1. Safe to Spend and "due before payday" are the payday brief's own numbers.
{
  const inputs = base()
  const s = buildWeeklySummary(inputs, today, "premium")!
  const brief = buildPaydayBrief(inputs, today)!
  check(!!s, "a summary is built")
  check(s.safeToSpend === brief.safeToSpend, `Safe to Spend matches the engine (${s.safeToSpend})`)
  check(s.dueBeforeNextPaycheck === brief.dueBeforeNext, "due before payday matches")
  check(s.nextPaycheckISO === "2026-12-04", "next paycheck Dec 4")
  check(s.usesEnteredBalance, "uses the entered checking balance")
}

// 2. This week = Nov 29 through Dec 5 only: rent (Dec 1) and Visa (Dec 3),
//    not the phone (Dec 12) or the car loan (Dec 20).
{
  const s = buildWeeklySummary(base(), today, "premium")!
  const names = s.dueThisWeek.map((e) => e.name)
  check(names.includes("Rent") && names.includes("Visa"), "rent and Visa are this week")
  check(!names.includes("Phone") && !names.includes("Car loan"), "later bills are not")
  check(s.dueThisWeekTotal === 1335, `week total 1200 + 135 = 1335 (got ${s.dueThisWeekTotal})`)
  check(s.dueThisWeek[0].dateISO <= s.dueThisWeek[s.dueThisWeek.length - 1].dateISO, "in date order")
}

// 3. Shield score is the Paycheck Shield page's number.
{
  const inputs = base()
  const s = buildWeeklySummary(inputs, today, "free")!
  const cash = resolveStartingCash(
    inputs.cashAccounts.filter((a) => a.kind === "checking"),
    { income: inputs.income as any, bills: inputs.bills as any, debts: inputs.debts as any, todayISO: "2026-11-29", savingsAccountIds: [] },
    0
  )
  const r = computePlanResilience({ income: inputs.income as any, bills: inputs.bills as any, debts: inputs.debts as any, goals: inputs.goals as any, today, startingCash: cash.amount })
  check(!!s.shield && s.shield.score === r.strengthScore, `Shield score ${r.strengthScore} matches`)
}

// 4. Debt-free date only for plans with the payoff tools.
{
  const free = buildWeeklySummary(base(), today, "free")!
  const acc = buildWeeklySummary(base(), today, "premium")!
  check(!!free.debts && free.debts.totalOwed === 13000 && free.debts.monthlyMinimums === 390, "totals for everyone")
  check(free.debts!.debtFreeLabel === null, "no debt-free date on Free")
  check(typeof acc.debts!.debtFreeLabel === "string" && acc.debts!.debtFreeLabel!.length > 0, "debt-free date on Accelerate")
  const freeHtml = weeklySummaryHtml(free, { name: "Sam", appUrl: "https://x.test", money, footer: "" })
  check(!freeHtml.includes("debt-free at minimums"), "Free email has no debt-free row")
}

// 5. Goals: active only.
{
  const s = buildWeeklySummary(base(), today, "free")!
  check(s.goals.length === 1 && s.goals[0].title === "Emergency fund", "completed goals left out")
}

// 6. Short before payday: subject and body say so, with the amount.
{
  const inputs = base()
  inputs.cashAccounts = [{ id: "c1", kind: "checking", name: "Checking", balance: 0, balance_as_of: "2026-11-28" } as any]
  const s = buildWeeklySummary(inputs, today, "free")!
  check(s.safeToSpend < 0, "projected negative")
  check(weeklySummarySubject(s, money).includes("looks short"), "subject warns")
  const html = weeklySummaryHtml(s, { name: "Sam", appUrl: "https://x.test", money, footer: "" })
  check(html.includes("projected to come up " + money(-s.safeToSpend) + " short"), "body gives the shortfall")
}

// 7. Labels, escaping and no income.
{
  const inputs = base()
  inputs.bills.push({ id: "b9", name: "<script>x</script>", amount: 10, frequency: "monthly", due_date: 2 })
  const s = buildWeeklySummary(inputs, today, "free")!
  const html = weeklySummaryHtml(s, { name: "A & B", appUrl: "https://x.test", money, footer: "[footer]" })
  check(html.includes("Projected safe to spend"), "Safe to Spend labeled projected")
  check(html.includes("projected from those entries"), "explains entered vs projected")
  check(!html.includes("<script>") && html.includes("&lt;script&gt;"), "bill names are escaped")
  check(html.includes("A &amp; B"), "name is escaped")
  check(html.includes("[footer]"), "unsubscribe footer included")
  const none = base()
  none.income = []
  check(buildWeeklySummary(none, today, "free") === null, "no income -> no email")
}

console.log(`weeklySummary: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
