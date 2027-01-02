// Jan 2 2027 (audit Phase 1): the "not counted" warning next to Safe to
// Spend must name exactly the bills/debts the engine skips for having no
// due day -- no more, no fewer. These tests pin the list rules AND prove,
// against the real engine, that an undated debt really is left out (so the
// warning is telling the truth) and that giving it a due day brings it back.
import { findUncountedItems, frequencyWord } from "../uncountedItems"
import { computeSafeToSpend, withStartingCash, type STSDebt, type STSIncome } from "../safeToSpend"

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

// List rules
{
  const items = findUncountedItems({
    bills: [
      { name: "Rent", amount: 1150, due_date: 1 },
      { name: "Gym", amount: 40, due_date: null, frequency: "monthly" },
      { name: "Free trial", amount: 0, due_date: null },
    ],
    debts: [
      { name: "Credit Card", minimum_payment: 400, due_date: null, balance: 10000 },
      { name: "Visa", minimum_payment: 95, due_date: 20, balance: 3200 },
      { name: "Deferred loan", minimum_payment: 0, due_date: null, balance: 8000 },
      { name: "Paid off card", minimum_payment: 35, due_date: null, balance: 0 },
      { name: "No balance column", minimum_payment: 25, due_date: null },
    ],
  })
  const names = items.map((i) => i.name)
  check(names.includes("Gym"), "an undated bill with an amount is listed")
  check(names.includes("Credit Card"), "an undated debt with a payment is listed")
  check(names.includes("No balance column"), "a debt without a balance field is treated as still owed")
  check(!names.includes("Rent") && !names.includes("Visa"), "dated items are not listed")
  check(!names.includes("Free trial") && !names.includes("Deferred loan"), "$0 payments are not listed")
  check(!names.includes("Paid off card"), "a paid-off debt is not listed")
  check(items.length === 3, "exactly three items listed")
  check(items.find((i) => i.name === "Credit Card")?.amount === 400, "the payment amount is kept")
  check(findUncountedItems({ bills: [], debts: [] }).length === 0, "nothing listed for an empty plan")
  // due_date 0 is what a blank form used to save in some rows; the engine
  // treats it as missing (`!row.due_date`), so the list must too.
  check(findUncountedItems({ bills: [{ name: "Zero", amount: 10, due_date: 0 }], debts: [] }).length === 1, "due day 0 counts as missing")
}

// Frequency words
check(frequencyWord("monthly") === "month", "monthly -> month")
check(frequencyWord(null) === "month", "missing frequency reads as monthly")
check(frequencyWord("biweekly") === "2 weeks", "biweekly -> 2 weeks")
check(frequencyWord("annual") === "year", "annual -> year")

// Agreement with the engine: an undated debt is NOT reserved; dating it is.
{
  const income: STSIncome[] = [{ amount: 1850, frequency: "biweekly", next_pay_date: "2026-01-15", income_type: null }]
  const today = new Date("2026-01-03T00:00:00")
  const run = (debts: STSDebt[]) =>
    withStartingCash(computeSafeToSpend({ income, bills: [], debts, goals: [], today }), {
      amount: 3500,
      source: "checking",
      asOf: "2026-01-03",
    }).safeToSpend
  const undated: STSDebt = { id: "cc", name: "Credit Card", minimum_payment: 400, due_date: null } as STSDebt
  const dated: STSDebt = { ...undated, due_date: 10 } as STSDebt
  const none = run([])
  const withUndated = run([undated])
  const withDated = run([dated])
  check(Math.abs(withUndated - none) < 0.005, "engine: an undated debt does not change Safe to Spend (so the warning is needed)")
  check(withDated < withUndated, "engine: the same debt with a due day lowers Safe to Spend")
  check(findUncountedItems({ bills: [], debts: [undated] }).length === 1, "the warning lists the undated debt")
  check(findUncountedItems({ bills: [], debts: [dated] }).length === 0, "the warning clears once it has a due day")
}

console.log(`uncountedItems: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
