// lib/__tests__/paycheckRows.test.ts
//
// Jan 2 2027 (audit Phase 3): the Paychecks page rows. Run with:
//
//   npx tsx lib/__tests__/paycheckRows.test.ts
//
// Locks in that every row figure comes straight from the engine (no new
// math), and covers the audit's four cases: a large cash buffer with tight
// paychecks (the test account), a paycheck that comes up short, a delayed
// paycheck, and split accounts.

import { projectPaycheckCycles, type CycleBill, type CycleDebt, type CycleIncome } from "../paycheckCycles"
import { computePlanResilience, computeAccountSplitPlanResilience, cycleVerdict } from "../planResilience"
import { capacityForCycle } from "../paycheckCapacity"
import { buildPaycheckRows } from "../paycheckRows"
import { periodStart } from "../paycheckLabels"
import type { CashAccountRow } from "../cashBalance"

let passed = 0
let failed = 0
function check(cond: boolean, label: string) {
  if (cond) {
    passed++
  } else {
    failed++
    console.log("  FAIL  " + label)
  }
}
const near = (a: number, b: number) => Math.abs(a - b) < 0.005

type NamedBill = CycleBill & { id: string; name: string; cash_account_id?: string | null }
type NamedDebt = CycleDebt & { id: string; name: string; cash_account_id?: string | null }

const today = new Date(2027, 0, 2) // Sat Jan 2 2027
const income: CycleIncome[] = [{ amount: 1850, frequency: "biweekly", next_pay_date: "2027-01-15" }]
const bills: NamedBill[] = [
  { id: "b1", name: "Rent", amount: 1500, due_date: 1, frequency: "monthly" },
  { id: "b2", name: "Phone", amount: 90, due_date: 20, frequency: "monthly" },
  { id: "b3", name: "Electric", amount: 140, due_date: 25, frequency: "monthly" },
]
const debts: NamedDebt[] = [{ id: "d1", name: "Car loan", minimum_payment: 400, due_date: 10 }]
const debtRows = (list: NamedDebt[]) => list.map((d) => ({ ...d, amount: d.minimum_payment }))

// --- 1. Big cash buffer, tight paychecks (the test account's case) -------
{
  const res = computePlanResilience({ income, bills, debts, goals: [], today, startingCash: 6000 })
  const rows = buildPaycheckRows(res.cycles, bills, debtRows(debts), res.scenarioResults)
  check(rows.length === 4, "shows the next 4 paychecks")
  check(rows[0].date === "2027-01-15", "first row is the next paycheck")
  res.cycles.slice(0, 4).forEach((c, i) => {
    const cap = capacityForCycle(c)
    check(near(rows[i].alone.cushion, c.cushion), `row ${i}: alone cushion is the engine's cushion`)
    check(rows[i].alone.pct === cap.capacityPct && rows[i].alone.level === cap.level, `row ${i}: alone % and level are Paycheck Capacity's`)
    check(near(rows[i].withCash.balanceAfter, c.runningBalance), `row ${i}: with-cash balance is the engine's running balance`)
    check(rows[i].withCash.verdict === cycleVerdict(c), `row ${i}: with-cash verdict is the engine's verdict`)
    check(near(rows[i].committed, c.billsDue + c.debtsDue + c.goalContribution), `row ${i}: committed matches the engine`)
    const itemsTotal = rows[i].items.reduce((s, it) => s + it.amount, 0)
    check(near(itemsTotal, c.billsDue + c.debtsDue), `row ${i}: listed items add up to bills + debts`)
  })
  const tightAlone = rows.find((r) => r.alone.level === "very_tight")
  check(!!tightAlone, "at least one paycheck is very tight on its own")
  check(tightAlone?.withCash.verdict === "survives", "...and still covered with the cash on hand")
  check(tightAlone?.fix.kind === "none" || tightAlone?.fix.kind === "watch", "a covered paycheck gets no fix, only a heads-up or all-clear")
}

// --- 2. A paycheck that comes up short gets one concrete fix -------------
{
  const heavyBills: NamedBill[] = [...bills, { id: "b4", name: "Tuition", amount: 3200, due_date: 5, frequency: "monthly" }]
  const res = computePlanResilience({ income, bills: heavyBills, debts, goals: [], today, startingCash: 0 })
  const rows = buildPaycheckRows(res.cycles, heavyBills, debtRows(debts), res.scenarioResults)
  const short = rows.find((r) => r.withCash.verdict === "breaks")
  check(!!short, "with no cash, a paycheck comes up short")
  const fix = short?.fix
  if (short && fix && fix.kind === "move_bill") {
    const cycle = res.cycles.find((c) => c.date === short.date)!
    check(near(fix.balanceAfterFix, cycle.runningBalance + fix.amount), "fix preview = running balance + the bill moved")
    const inWindow = short.items.filter((it) => heavyBills.some((b) => b.name === it.name))
    check(inWindow.every((it) => it.amount <= fix.amount + 0.005), "the fix names the largest bill in that period")
  } else {
    check(false, "the short paycheck's fix is to move a bill (got " + short?.fix.kind + ")")
  }
}

// --- 2b. A paycheck that's short only because an earlier one was --------
{
  const heavyBills: NamedBill[] = [...bills, { id: "b4", name: "Tuition", amount: 2600, due_date: 5, frequency: "monthly" }]
  const res = computePlanResilience({ income, bills: heavyBills, debts, goals: [], today, startingCash: 300 })
  const rows = buildPaycheckRows(res.cycles, heavyBills, debtRows(debts), res.scenarioResults)
  const firstShort = rows.find((r) => r.withCash.verdict === "breaks")!
  check(firstShort.fix.kind === "move_bill", "the first short paycheck gets a concrete fix")
  const later = rows.filter((r) => r.date > firstShort.date && r.fix.kind === "earlier_shortfall")
  check(later.length > 0, "a later paycheck that starts negative points back to the first short one")
  check(later.every((r) => r.fix.kind === "earlier_shortfall" && r.fix.firstShortDate === firstShort.date), "...naming that paycheck's date")
  for (const r of later) {
    const c = res.cycles.find((x) => x.date === r.date)!
    check(c.runningBalance - c.cushion < 0, `${r.date}: it really did start the period below zero`)
  }
}

// --- 3. Only debt minimums in the way ------------------------------------
{
  const onlyDebt: NamedDebt[] = [{ id: "d2", name: "Loan", minimum_payment: 4500, due_date: 18 }]
  const res = computePlanResilience({ income, bills: [], debts: onlyDebt, goals: [], today, startingCash: 0 })
  const rows = buildPaycheckRows(res.cycles, [] as NamedBill[], debtRows(onlyDebt), res.scenarioResults)
  const short = rows.find((r) => r.withCash.verdict !== "survives")
  check(short?.fix.kind === "debt_minimums", "a shortfall from debt alone points to the payoff plan, not a bill")
}

// --- 4. Delayed paycheck: the heads-up names the mildest surprise ---------
{
  const res = computePlanResilience({ income, bills, debts, goals: [], today, startingCash: 900 })
  const rows = buildPaycheckRows(res.cycles, bills, debtRows(debts), res.scenarioResults)
  for (const r of rows) {
    if (r.fix.kind !== "watch") continue
    const label = r.fix.scenarioLabel
    const idx = res.scenarioResults.findIndex((s) => s.scenario.label === label)
    const earlier = res.scenarioResults.slice(0, idx).some((s) => s.cycles.find((c) => c.date === r.date)?.verdict === "breaks")
    check(!earlier && idx >= 0, `heads-up for ${r.date} is the first surprise that breaks it (${label})`)
  }
  const delayed = res.scenarioResults.find((s) => s.scenario.kind === "incomeDelayed")
  check(!!delayed && delayed.cycles.length === res.cycles.length, "the delayed-paycheck test runs on every paycheck")
}

// --- 5. Split accounts: each account's rows use only its own items -------
{
  const checking: CashAccountRow[] = [
    { id: "a1", kind: "checking", name: "Main", balance: 2000, balance_as_of: "2027-01-02" },
    { id: "a2", kind: "checking", name: "Bills", balance: 300, balance_as_of: "2027-01-02" },
  ]
  const splitIncome = [{ ...income[0], cash_account_id: "a1" }]
  const splitBills: NamedBill[] = [
    { ...bills[0], cash_account_id: "a1" },
    { ...bills[1], cash_account_id: "a2" },
    { ...bills[2], cash_account_id: "a2" },
  ]
  const splitDebts: NamedDebt[] = [{ ...debts[0], cash_account_id: "a2" }]
  const split = computeAccountSplitPlanResilience({
    checkingAccounts: checking,
    income: splitIncome,
    bills: splitBills,
    debts: splitDebts,
    goals: [],
    todayISO: "2027-01-02",
    today,
  })
  check(split.isSplit, "two linked accounts split")
  for (const acct of split.accounts) {
    if (!acct.result.hasPlan) continue
    const rows = buildPaycheckRows(acct.result.cycles, acct.bills, debtRows(acct.debts), acct.result.scenarioResults)
    const ownNames = new Set([...acct.bills.map((b) => b.name), ...acct.debts.map((d) => d.name)])
    check(rows.every((r) => r.items.every((it) => ownNames.has(it.name))), `${acct.account.name}: rows list only that account's items`)
  }
}

// --- 6. Pay period dates ---------------------------------------------------
check(periodStart("2027-01-29") === "2027-01-30", "period starts the day after the previous paycheck")
check(periodStart("2027-01-31") === "2027-02-01", "period start crosses a month")
check(periodStart("2026-12-31") === "2027-01-01", "period start crosses a year")

// Sanity: the projection these rows sit on is the one everything else uses.
{
  const a = projectPaycheckCycles({ income, bills, debts, goals: [], today, startingCash: 6000, monthsForward: 3 })
  const b = computePlanResilience({ income, bills, debts, goals: [], today, startingCash: 6000 }).cycles
  check(a.length === b.length && a.every((c, i) => near(c.runningBalance, b[i].runningBalance)), "Shield and Home share one projection")
}

console.log(`paycheckRows: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
