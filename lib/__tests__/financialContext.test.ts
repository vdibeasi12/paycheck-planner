// lib/__tests__/financialContext.test.ts
//
// Nov 30 2026. lib/financialContext.ts hands the AI chat a "client file" of
// the user's money. The one property that matters: every number in it is the
// SAME number the app's own pages show. The chat must never be a second,
// disagreeing calculator -- the same failure this codebase has had to fix
// several times on Safe to Spend.
//
// Run with: npx tsx lib/__tests__/financialContext.test.ts

import { buildFinancialFile } from "../financialContext"
import { computeSafeToSpend, withStartingCash } from "../safeToSpend"
import { resolveStartingCash, savingsAccountIdsOf, type CashAccountRow } from "../cashBalance"
import { computeMonthlySafeToSpend } from "../monthlySafeToSpend"
import { simulate, monthLabel } from "../payoffSimulate"
import { computePlanResilience, computeAccountSplitPlanResilience } from "../planResilience"
import { detectStartingCycleSnapshot } from "../planDrift"
import { buildPaycheckSnapshot } from "../paycheckSnapshot"

let passed = 0
let failed = 0

function assertTrue(cond: boolean, label: string) {
  if (cond) {
    passed++
    console.log(`  PASS  ${label}`)
  } else {
    failed++
    console.error(`  FAIL  ${label}`)
  }
}

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Math.round(n * 100) / 100
  )

const today = new Date(2026, 10, 30) // Nov 30 2026, local midnight
const todayISO = "2026-11-30"

const income = [
  { name: "Day job", amount: 2000, frequency: "biweekly", income_type: null, next_pay_date: "2026-12-04", cash_account_id: null },
]
const bills = [
  { id: "b1", name: "Rent", amount: 1200, frequency: "monthly", due_date: 1, paid_through: null, bimonthly_parity: null, cash_account_id: null },
  { id: "b2", name: "Phone", amount: 85, frequency: "monthly", due_date: 12, paid_through: null, bimonthly_parity: null, cash_account_id: null },
]
const debts = [
  { id: "d1", name: "Visa", balance: 5000, interest_rate: 24.99, minimum_payment: 150, due_date: 20, debt_type: "credit_card", cash_account_id: null },
  { id: "d2", name: "Car loan", balance: 12000, interest_rate: 6.4, minimum_payment: 350, due_date: 15, debt_type: "auto", cash_account_id: null },
]
const goals = [{ id: "g1", title: "Emergency fund", target_amount: 3000, current_amount: 400, deadline: "2027-06-30", status: "active" }]
const checking: CashAccountRow = { id: "c1", kind: "checking", name: "Main Checking", balance: 3000, balance_as_of: "2026-11-29" }
const savingsSmall: CashAccountRow = { id: "s1", kind: "savings", name: "Rainy Day", balance: 500, balance_as_of: "2026-11-29" }
const savingsHuge: CashAccountRow = { ...savingsSmall, balance: 500000 }

function file(overrides: Partial<Parameters<typeof buildFinancialFile>[0]> = {}) {
  return buildFinancialFile({
    today,
    currency: "USD",
    income,
    bills,
    debts,
    goals,
    cashAccounts: [checking, savingsSmall],
    ...overrides,
  })
}

function section(text: string, header: string): string {
  const start = text.indexOf(header)
  if (start < 0) return ""
  const rest = text.slice(start)
  const end = rest.indexOf("\n\n")
  return end < 0 ? rest : rest.slice(0, end)
}

console.log("Test 1: Safe to Spend in the file is the engine's own number")
{
  const cash = [checking, savingsSmall]
  let r = computeSafeToSpend({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today })
  const sc = resolveStartingCash(
    cash.filter((a) => a.kind === "checking"),
    { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds: savingsAccountIdsOf(cash) },
    r.lastPaycheckAmount
  )
  r = withStartingCash(r, sc)
  const text = file()
  assertTrue(text.includes(`Safe to spend right now: ${money(r.safeToSpend)}`), `file states ${money(r.safeToSpend)}`)
  if (r.lowestDate) assertTrue(text.includes(`Tightest day ahead: ${r.lowestDate}`), `tightest day is ${r.lowestDate}`)
}

console.log("Test 2: savings never changes anything spendable")
{
  const a = section(file({ cashAccounts: [checking, savingsSmall] }), "SAFE TO SPEND")
  const b = section(file({ cashAccounts: [checking, savingsHuge] }), "SAFE TO SPEND")
  assertTrue(a.length > 0 && a === b, "Safe to Spend section identical with $500 or $500,000 in savings")
  assertTrue(file().includes("emergency money; the app never counts savings as spendable"), "savings is labelled as not spendable")
}

console.log("Test 3: monthly picture matches the This Month card")
{
  const m = computeMonthlySafeToSpend({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today })
  const text = file()
  assertTrue(text.includes(`- Income: ${money(m.monthlyIncome)}`), `monthly income ${money(m.monthlyIncome)}`)
  assertTrue(text.includes(`- Left after those commitments: ${money(m.financiallyFreeMoney)}`), `left over ${money(m.financiallyFreeMoney)}`)
}

console.log("Test 4: payoff dates come from the Payoff Plan simulator")
{
  const active = debts.map((d) => ({ id: d.id, name: d.name, balance: d.balance, interest_rate: d.interest_rate, minimum_payment: d.minimum_payment, debt_type: d.debt_type }))
  const start = new Date(2026, 10, 1)
  const ava = simulate(active, "avalanche", 0, start, "rate")
  const text = file()
  assertTrue(
    text.includes(`debt-free ${monthLabel(start, ava.months - 1)}, total interest ${money(ava.totalInterest)}`),
    `avalanche at minimums: ${monthLabel(start, ava.months - 1)} / ${money(ava.totalInterest)}`
  )
}

console.log("Test 5: every bill, debt, income and goal is named")
{
  const text = file()
  for (const n of ["Rent", "Phone", "Visa", "Car loan", "Day job", "Emergency fund", "Main Checking"]) {
    assertTrue(text.includes(n), `mentions ${n}`)
  }
}

console.log("Test 6: a brand-new user does not crash and is told what is missing")
{
  const text = buildFinancialFile({ today, currency: "USD", income: [], bills: [], debts: [], goals: [], cashAccounts: [] })
  assertTrue(text.includes("Cannot be calculated yet: no income has been entered"), "explains Safe to Spend needs income")
  assertTrue(text.includes("No income entered (Income page)"), "lists missing income")
  assertTrue(text.includes("No debts entered."), "says no debts")
}

console.log("Test 7: commitments larger than income are flagged, not hidden")
{
  const text = file({ income: [{ ...income[0], amount: 300 }] })
  assertTrue(text.includes("NEGATIVE: commitments are larger than income"), "negative month flagged")
}

console.log("Test 8: a large account stays small enough to send with every message")
{
  const manyBills = Array.from({ length: 40 }, (_, i) => ({ ...bills[1], id: `mb${i}`, name: `Bill ${i}`, amount: 10 }))
  const manyDebts = Array.from({ length: 40 }, (_, i) => ({ ...debts[0], id: `md${i}`, name: `Card ${i}`, balance: 1000 + i, minimum_payment: 35 }))
  const text = file({ bills: manyBills, debts: manyDebts, income: [{ ...income[0], amount: 9000 }] })
  assertTrue(text.length < 16000, `under 16,000 characters (got ${text.length})`)
  assertTrue(text.includes("...and 15 more"), "long lists are capped with a count")
}

console.log("Test 9: the same input always produces the same file")
{
  assertTrue(file() === file(), "deterministic")
}

console.log("Test 10: split accounts get their own numbers")
{
  const chime: CashAccountRow = { id: "c2", kind: "checking", name: "Chime", balance: 400, balance_as_of: "2026-11-29" }
  const text = buildFinancialFile({
    today,
    currency: "USD",
    income: [
      { ...income[0], cash_account_id: "c1" },
      { ...income[0], name: "Side gig", amount: 600, cash_account_id: "c2" },
    ],
    bills: [{ ...bills[0], cash_account_id: "c1" }, { ...bills[1], cash_account_id: "c2" }],
    debts: [{ ...debts[1], cash_account_id: "c1" }, { ...debts[0], cash_account_id: "c2" }],
    goals,
    cashAccounts: [checking, chime],
  })
  assertTrue(text.includes('Account "Main Checking":') && text.includes('Account "Chime":'), "one block per checking account")
}

console.log("Test 11 (Phase 4): every section says whether it is entered or projected")
{
  const text = file()
  for (const h of ["ACCOUNTS [ENTERED]", "SAFE TO SPEND [PROJECTED]", "COMING UP IN THE NEXT 30 DAYS [PROJECTED]", "PAYCHECK SHIELD [PROJECTED]", "A TYPICAL MONTH [PROJECTED]", "DEBTS [ENTERED]", "PAYOFF [PROJECTED]", "BILLS [ENTERED]", "INCOME [ENTERED]", "SAVINGS GOALS [ENTERED]"]) {
    assertTrue(text.includes(h), `labeled: ${h}`)
  }
  assertTrue(text.includes("no figure is a confirmed bank balance"), "says nothing is a confirmed bank balance")
}

console.log("Test 12 (Phase 4): Paycheck Shield score is the Shield page's own number")
{
  const sc = resolveStartingCash([checking], { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds: savingsAccountIdsOf([checking, savingsSmall]) }, 0)
  const r = computePlanResilience({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today, startingCash: sc.amount })
  const sh = section(file(), "PAYCHECK SHIELD")
  assertTrue(sh.includes(`Plan strength score: ${r.strengthScore} out of 100`), `score ${r.strengthScore} matches the engine`)
  for (const sr of r.scenarioResults) {
    assertTrue(sh.includes(sr.scenario.label), `scenario listed: ${sr.scenario.label}`)
  }
  // A household that cannot absorb a $1,500 emergency is told so.
  const broke = file({ cashAccounts: [{ ...checking, balance: 0 }] })
  const r0 = computePlanResilience({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today, startingCash: resolveStartingCash([{ ...checking, balance: 0 }], { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds: [] }, 0).amount })
  const breaks = r0.scenarioResults.filter((x) => x.worstVerdict === "breaks").map((x) => x.scenario.label)
  assertTrue(breaks.length > 0, "the empty-checking household has scenarios that break")
  assertTrue(section(broke, "PAYCHECK SHIELD").includes("would come up short with: " + breaks.join("; ")), "file names the scenarios that break")
  // Savings never props up the score (emergency money).
  const rich = file({ cashAccounts: [checking, savingsHuge] })
  assertTrue(section(rich, "PAYCHECK SHIELD").includes(`Plan strength score: ${r.strengthScore} out of 100`), "a huge savings balance does not change the score")
}

console.log("Test 13 (Phase 4): split accounts get their own Shield, overall = weakest")
{
  const chime: CashAccountRow = { id: "c2", kind: "checking", name: "Chime", balance: 0, balance_as_of: "2026-11-29" }
  const inc = [{ ...income[0], cash_account_id: "c1" }]
  const bl = [{ ...bills[0], cash_account_id: "c1" }, { ...bills[1], amount: 900, cash_account_id: "c2" }]
  const db = [{ ...debts[1], cash_account_id: "c1" }]
  const split = computeAccountSplitPlanResilience({ checkingAccounts: [checking, chime], income: inc as any, bills: bl as any, debts: db as any, goals: goals as any, todayISO, today })
  assertTrue(split.isSplit, "fixture is split")
  const text = buildFinancialFile({ today, currency: "USD", income: inc, bills: bl, debts: db, goals, cashAccounts: [checking, chime] })
  assertTrue(section(text, "PAYCHECK SHIELD").includes(`Overall score is the weakest account's: ${split.overallStrengthScore} out of 100`), `overall ${split.overallStrengthScore} = weakest account`)
}

console.log("Test 14 (Phase 4): Plan Drift shows a real change, and nothing when there is none")
{
  const payday = new Date(2026, 11, 4)
  const planned = detectStartingCycleSnapshot({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today: payday })
  assertTrue(!!planned && planned.cycleDate === "2026-12-04", "a snapshot is taken on payday")
  if (planned) {
    const same = buildFinancialFile({ today: payday, currency: "USD", income, bills, debts, goals, cashAccounts: [checking], latestPlanSnapshot: planned })
    assertTrue(section(same, "PLAN DRIFT").includes("has not moved"), "unchanged plan: no drift")
    // Rent (due the 1st) falls in the window this paycheck covers.
    const rentUp = bills.map((b) => (b.id === "b1" ? { ...b, amount: 1235 } : b))
    const moved = buildFinancialFile({ today: payday, currency: "USD", income, bills: rentUp, debts, goals, cashAccounts: [checking], latestPlanSnapshot: planned })
    const d = section(moved, "PLAN DRIFT")
    assertTrue(d.includes(`Bills: planned ${money(planned.billsAmount)}, now ${money(planned.billsAmount + 35)} (+$35.00)`), "rent up $35 shows as bills +$35")
    assertTrue(d.includes("Biggest change: bills (up $35.00)"), "names bills as the biggest change")
  }
  assertTrue(!file().includes("PLAN DRIFT"), "no snapshot: no drift section")
}

console.log("Test 15 (Phase 4): the dashboard sentence adds up to Safe to Spend")
{
  let r = computeSafeToSpend({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today })
  const sc = resolveStartingCash([checking], { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds: [] }, r.lastPaycheckAmount)
  r = withStartingCash(r, sc)
  const snap = buildPaycheckSnapshot(r)
  assertTrue(!!snap && snap.reconciles, "fixture snapshot reconciles")
  if (snap) {
    assertTrue(file({ cashAccounts: [checking] }).includes(`= ${money(snap.safeToSpend)}`) && Math.abs(snap.onHand + snap.incoming - snap.billsOut - snap.debtsOut - snap.transfersOut - snap.safeToSpend) < 0.01, "on hand + in - out = Safe to Spend")
  }
}

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
