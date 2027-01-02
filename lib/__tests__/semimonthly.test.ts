// Jan 2 2027 (audit Phase 2): twice-a-month pay ("semimonthly").
// Pins the schedule rules, and proves the strongest property available:
// one twice-a-month row gives EXACTLY the same Safe to Spend as two monthly
// rows on the same two days -- so the new schedule cannot disagree with
// the engine Safe to Spend already trusts.
import { occurrencesInMonth, semimonthlyDays, payScheduleLabel } from "../schedule"
import { projectIncomeOccurrences } from "../paycheckCycles"
import { computeSafeToSpend, withStartingCash, type STSIncome, type STSBill, type STSDebt } from "../safeToSpend"
import { monthlyFactor } from "../monthlyFactor"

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
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// semimonthlyDays
check(eq(semimonthlyDays(1, 15), [1, 15]), "1st and 15th")
check(eq(semimonthlyDays(15, 1), [1, 15]), "days are returned in order")
check(eq(semimonthlyDays(15, 31), [15, 31]), "31 means the last day")
check(eq(semimonthlyDays(5, null), [5, 20]), "missing second day falls back 15 days later")
check(eq(semimonthlyDays(20, undefined), [5, 20]), "missing second day falls back 15 days earlier")
check(eq(semimonthlyDays(10, 10), [10, 25]), "same day twice falls back to 15 days apart")
check(eq(semimonthlyDays(10, 45), [10, 25]), "an out-of-range second day falls back")

// occurrencesInMonth
check(eq(occurrencesInMonth("2027-01-01", "semimonthly", 2027, 0, 15), ["2027-01-01", "2027-01-15"]), "Jan: 1st and 15th")
check(eq(occurrencesInMonth("2027-01-15", "semimonthly", 2027, 1, 31), ["2027-02-15", "2027-02-28"]), "Feb: last day clamps to the 28th")
check(eq(occurrencesInMonth("2027-01-15", "semimonthly", 2028, 1, 31), ["2028-02-15", "2028-02-29"]), "leap year: the 29th")
check(eq(occurrencesInMonth("2027-01-15", "semimonthly", 2027, 3, 31), ["2027-04-15", "2027-04-30"]), "30-day month: the 30th")
check(eq(occurrencesInMonth("2027-03-15", "semimonthly", 2027, 0, 1), ["2027-01-01", "2027-01-15"]), "months before the anchor are projected too")
check(occurrencesInMonth("2027-01-15", "semimonthly", 2027, 1, 29).length === 2, "29th in February still two paychecks (both clamp)")
check(eq(occurrencesInMonth(null, "semimonthly", 2027, 0, 15), []), "no anchor date, no paychecks")

// Other schedules untouched
check(eq(occurrencesInMonth("2027-01-08", "biweekly", 2027, 0), ["2027-01-08", "2027-01-22"]), "biweekly unchanged")
check(eq(occurrencesInMonth("2027-01-05", "monthly", 2027, 1), ["2027-02-05"]), "monthly unchanged")
check(eq(occurrencesInMonth("2027-01-05", "monthly", 2027, 1, 20), ["2027-02-05"]), "a stray second day is ignored for monthly")

// Projection: 3 months = 6 paychecks
{
  const occ = projectIncomeOccurrences(
    [{ amount: 1500, frequency: "semimonthly", next_pay_date: "2027-01-15", second_pay_day: 31 }],
    2027,
    0,
    3
  )
  check(occ.length === 6, "three months of twice-a-month pay is six paychecks")
  check(occ.map((o) => o.date).includes("2027-02-28"), "February's second paycheck is on the 28th")
}

// Monthly rollups count it twice a month
check(monthlyFactor("semimonthly") === 2, "monthlyFactor: twice a month is 2")

// Labels
check(payScheduleLabel("semimonthly", "2027-01-01", 15) === "twice a month (the 1st and 15th)", "label: 1st and 15th")
check(payScheduleLabel("semimonthly", "2027-01-15", 31) === "twice a month (the 15th and last day)", "label: last day")
check(payScheduleLabel("biweekly") === "every 2 weeks", "label: biweekly")

// Engine equivalence: one semimonthly row == two monthly rows on the same days
{
  const bills: STSBill[] = [
    { amount: 1150, due_date: 1 },
    { amount: 95, due_date: 12 },
    { amount: 65, due_date: 18 },
    { amount: 55, due_date: 28 },
  ] as STSBill[]
  const debts: STSDebt[] = [{ minimum_payment: 310, due_date: 5 }]
  const semi: STSIncome[] = [{ amount: 1500, frequency: "semimonthly", next_pay_date: "2027-01-15", income_type: null, second_pay_day: 1 }] as STSIncome[]
  const twoMonthly: STSIncome[] = [
    { amount: 1500, frequency: "monthly", next_pay_date: "2026-12-01", income_type: null },
    { amount: 1500, frequency: "monthly", next_pay_date: "2026-12-15", income_type: null },
  ]
  for (const todayISO of ["2027-01-03", "2027-01-16", "2027-01-31", "2027-02-20"]) {
    const today = new Date(todayISO + "T00:00:00")
    const run = (income: STSIncome[]) =>
      withStartingCash(computeSafeToSpend({ income, bills, debts, goals: [], today }), {
        amount: 2000,
        source: "checking",
        asOf: todayISO,
      })
    const a = run(semi)
    const b = run(twoMonthly)
    check(Math.abs(a.safeToSpend - b.safeToSpend) < 0.005, `engine: same Safe to Spend on ${todayISO} (${a.safeToSpend} vs ${b.safeToSpend})`)
    check(a.lowestDate === b.lowestDate, `engine: same tightest day on ${todayISO}`)
    check(a.lastPaycheckDate === b.lastPaycheckDate, `engine: same last paycheck on ${todayISO}`)
  }
}

console.log(`semimonthly: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
