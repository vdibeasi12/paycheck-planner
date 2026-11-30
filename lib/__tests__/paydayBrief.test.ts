// lib/__tests__/paydayBrief.test.ts
//
// Nov 30 2026 (Phase 3). lib/paydayBrief.ts is what the payday reminder and
// the paycheck risk warning say a paycheck has to cover. It must give the
// same Safe to Spend the app's own engine gives on that day, count only what
// is due before the NEXT paycheck, use a real checking balance when there is
// one, and never let room in one account hide a shortfall in another.
//
// Run with: npx tsx lib/__tests__/paydayBrief.test.ts

import { buildPaydayBrief, type PlanInputs } from "../paydayBrief"
import { computeSafeToSpend } from "../safeToSpend"

let passed = 0
let failed = 0
function check(cond: boolean, label: string) {
  if (cond) passed++
  else {
    failed++
    console.error(`FAIL: ${label}`)
  }
}

const payday = new Date(2026, 11, 4) // Fri, Dec 4 2026
const day = (offset: number) => new Date(2026, 11, 4 + offset).getDate()

function base(): PlanInputs {
  return {
    income: [{ name: "Job", amount: 2450, frequency: "biweekly", next_pay_date: "2026-12-04" }],
    bills: [
      { id: "b1", name: "Rent", amount: 850, frequency: "monthly", due_date: day(3) },
      // Due after the next paycheck (Dec 18), so not this paycheck's job.
      { id: "b2", name: "Phone", amount: 68, frequency: "monthly", due_date: day(20) },
    ],
    debts: [{ id: "d1", name: "Visa", minimum_payment: 135, due_date: day(5), balance: 4000 }],
    goals: [],
    cashAccounts: [],
  }
}

// 1. Only what is due before the next paycheck; Safe to Spend matches the engine.
{
  const inputs = base()
  const b = buildPaydayBrief(inputs, payday)!
  check(!!b, "a brief is built")
  check(b.nextPaycheckISO === "2026-12-18", "next paycheck is two weeks later")
  check(b.dueBeforeNext === 985, `due before next = rent + Visa = 985 (got ${b.dueBeforeNext})`)
  const engine = computeSafeToSpend({ ...(inputs as any), today: payday })
  check(b.safeToSpend === engine.safeToSpend, "Safe to Spend is the engine's number")
  check(b.safeToSpend === 1465, `2450 - 850 - 135 = 1465 (got ${b.safeToSpend})`)
  check(!b.shortfall && b.shortBy === 0, "no shortfall")
}

// 2. A checking balance entered before payday is carried forward and counts.
{
  const inputs = base()
  inputs.cashAccounts = [{ id: "c1", kind: "checking", name: "Checking", balance: 300, balance_as_of: "2026-11-30" } as any]
  const b = buildPaydayBrief(inputs, payday)!
  check(b.safeToSpend === 1765, `300 on hand + 2450 - 985 = 1765 (got ${b.safeToSpend})`)
}

// 3. A paycheck that can't cover what's due is flagged, with the gap.
{
  const inputs = base()
  inputs.bills.push({ id: "b3", name: "Big bill", amount: 2000, frequency: "monthly", due_date: day(8) })
  const b = buildPaydayBrief(inputs, payday)!
  check(b.shortfall, "flagged short")
  check(b.shortBy === 535, `short by 2985 - 2450 = 535 (got ${b.shortBy})`)
}

// 4. No income, or no pay date: nothing to say, so no brief.
{
  const inputs = base()
  inputs.income = []
  check(buildPaydayBrief(inputs, payday) === null, "no income -> null")
  const noDate = base()
  noDate.income = [{ name: "Job", amount: 2450, frequency: "biweekly", next_pay_date: null }]
  check(buildPaydayBrief(noDate, payday) === null, "no pay date -> null")
}

// 5. Split accounts: a shortfall in one checking account is not hidden by
//    room in the other.
{
  const inputs: PlanInputs = {
    income: [{ name: "Job", amount: 2450, frequency: "biweekly", next_pay_date: "2026-12-04", cash_account_id: "a" }],
    bills: [
      { id: "b1", name: "Rent", amount: 850, frequency: "monthly", due_date: day(3), cash_account_id: "a" },
      { id: "b2", name: "Car", amount: 400, frequency: "monthly", due_date: day(6), cash_account_id: "b" },
    ],
    debts: [],
    goals: [],
    cashAccounts: [
      { id: "a", kind: "checking", name: "Main", balance: 0, balance_as_of: "2026-12-03" } as any,
      { id: "b", kind: "checking", name: "Bills", balance: 100, balance_as_of: "2026-12-03" } as any,
    ],
  }
  const b = buildPaydayBrief(inputs, payday)!
  check(b.isSplit, "recognized as split across accounts")
  check(b.shortfall, `the Bills account (100 on hand, 400 due) is short even though Main has room (got ${b.safeToSpend})`)
}

console.log(`paydayBrief: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
