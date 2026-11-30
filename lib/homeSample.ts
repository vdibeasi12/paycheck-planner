// lib/homeSample.ts
//
// Nov 30 2026. ONE sample household for every product visual on the
// homepage (hero window, phone mock, paycheck allocation, money health,
// debt payoff), so the numbers can never disagree with each other again.
//
// Before this, each section hand-typed its own figures and they drifted
// apart: the hero said "$6,120 left" on debt while the payoff section said
// "$18,400 Balance Today" for the same person, the allocation bar rounded
// $570 of $2,450 to 24% (it is 23%), and the hero's upcoming bills were
// frozen at "Aug 29" and "Sep 2" next to a live December paycheck date.
//
// Now:
//  - Every amount is derived from the lists below. Safe to Spend is the
//    paycheck minus what it has to cover, the same way the app does it for
//    a paycheck with nothing left over from the last one.
//  - Every date is relative to "today": the next payday is the coming
//    Friday, and each bill falls a fixed number of days after it, before
//    the following payday. Nothing goes stale.
//  - The payoff dates, months saved and interest saved are not typed in at
//    all. They come from lib/payoffSimulate.ts, the same engine the Payoff
//    Plan page uses, run on the sample debts.
//  - Nov 30 2026 (Phase 2): Safe to Spend, its day-by-day breakdown and the
//    Paycheck Shield stress test come from the app's own engines
//    (lib/safeToSpend.ts, lib/planResilience.ts), run on this household as
//    if its paycheck landed today. The debt minimums ($135 + $60 + $255) are
//    the $450 debt payment, and savings is a $250 scheduled transfer, so the
//    engine's Safe to Spend is exactly paycheck - bills - debt - savings.
//
// This is illustrative sample data, clearly a demo household -- not a
// claim about real users' results.

import { simulate, monthLabel, type Debt } from "./payoffSimulate"
import { computeSafeToSpend } from "./safeToSpend"
import { computePlanResilience, type ScenarioVerdict } from "./planResilience"
import { toISODate } from "./paycheckCycles"

// The server renders the homepage before it knows the visitor's date, so it
// renders this fixed day; the page swaps in the real date before the first
// paint (a layout effect in app/page.tsx). Fixed, so the server HTML and the
// browser's first render always match.
export const HOME_SAMPLE_SERVER_DATE = new Date(2026, 11, 1)

export const SAMPLE_PAYCHECK = 2450
export const SAMPLE_PAY_DAYS = 14 // paid every other Friday
export const SAMPLE_SAVINGS_PER_PAYCHECK = 250
export const SAMPLE_DEBT_PER_PAYCHECK = 450

// Bills due between this payday and the next one (offset = days after
// payday). Total $1,180.
export const SAMPLE_BILLS = [
  { name: "Rent", amount: 850, offsetDays: 3 },
  { name: "Electric", amount: 120, offsetDays: 6 },
  { name: "Car insurance", amount: 142, offsetDays: 9 },
  { name: "Phone", amount: 68, offsetDays: 11 },
] as const

// Savings goes out as a scheduled transfer the day after payday.
export const SAMPLE_SAVINGS_OFFSET_DAYS = 1

// Debts, with the day (after payday) each minimum payment is due. The
// minimums add up to the $450 debt payment ($135 + $60 + $255).
export const SAMPLE_DEBTS: (Debt & { offsetDays: number })[] = [
  { id: "visa", name: "Visa", balance: 4800, interest_rate: 24.99, minimum_payment: 135, offsetDays: 5 },
  { id: "mastercard", name: "Mastercard", balance: 2100, interest_rate: 21.49, minimum_payment: 60, offsetDays: 8 },
  { id: "car", name: "Car loan", balance: 11500, interest_rate: 6.9, minimum_payment: 255, offsetDays: 12 },
]

// The Paycheck Shield scenarios the homepage shows (by their label in
// lib/planResilience.ts DEFAULT_SCENARIOS).
const SHOWN_SCENARIOS = [
  "Unexpected $250 expense",
  "$750 car repair",
  "Paycheck delayed 3 days",
  "10% income reduction",
  "Miss one paycheck",
]

// What the household owed when it started (a store card is already paid
// off, which is the "First Debt Paid Off" milestone on the homepage).
export const SAMPLE_STARTING_DEBT = 27000

export type HomeSample = {
  paycheck: number
  nextPayday: Date
  nextPaydayLabel: string // "Friday, December 4"
  bills: number
  debtPayment: number
  savings: number
  safeToSpend: number
  upcoming: { name: string; amount: number; dateLabel: string }[]
  debtLeft: number
  debtPaidPct: number
  // What the Safe to Spend engine says for the day the paycheck lands.
  sts: {
    nextPaydayAfterLabel: string // "Fri, Dec 18"
    events: { dateLabel: string; name: string; delta: number; balanceAfter: number; lowest: boolean }[]
    lowestName: string | null
    lowestDateLabel: string | null
  }
  shield: {
    score: number
    rating: "Strong" | "OK" | "Vulnerable"
    scenarios: { label: string; verdict: ScenarioVerdict }[]
  }
  plan: {
    monthlyDebtBudget: number
    minimumsTotal: number
    currentPathDate: string // "Jul 2030"
    planDate: string // "Aug 2028"
    currentPathMonths: number
    planMonths: number
    monthsSooner: number
    interestSaved: number
  }
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

function shortDate(d: Date): string {
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`
}

// The coming Friday (a week from today when today is Friday).
export function nextFriday(today: Date): Date {
  const t = startOfDay(today)
  const days = (5 - t.getDay() + 7) % 7 || 7
  return addDays(t, days)
}

function shortDay(d: Date): string {
  return `${DAYS[d.getDay()].slice(0, 3)}, ${shortDate(d)}`
}

function fromISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

// The sample household in the shapes the app's engines take.
function engineInputs(nextPayday: Date) {
  const on = (offset: number) => addDays(nextPayday, offset).getDate()
  const income = [{ amount: SAMPLE_PAYCHECK, frequency: "biweekly", next_pay_date: toISODate(nextPayday) }]
  const bills = [
    { name: "To savings", amount: SAMPLE_SAVINGS_PER_PAYCHECK, due_date: on(SAMPLE_SAVINGS_OFFSET_DAYS), frequency: "monthly" },
    ...SAMPLE_BILLS.map((b) => ({ name: b.name, amount: b.amount, due_date: on(b.offsetDays), frequency: "monthly" })),
  ]
  const debts = SAMPLE_DEBTS.map((d) => ({ name: d.name, minimum_payment: d.minimum_payment, due_date: on(d.offsetDays) }))
  return { income, bills, debts, goals: [] as never[] }
}

export function buildHomeSample(today: Date): HomeSample {
  const nextPayday = nextFriday(today)

  const bills = SAMPLE_BILLS.reduce((s, b) => s + b.amount, 0)

  // Safe to Spend, exactly as the app computes it, on the day the paycheck
  // lands (no checking balance entered, so the paycheck is the starting cash).
  const inputs = engineInputs(nextPayday)
  const stsResult = computeSafeToSpend({ ...inputs, today: nextPayday })
  const safeToSpend = Math.round(stsResult.safeToSpend)
  const lowestISO = stsResult.lowestDate
  const nextAfter = stsResult.nextPaycheckDate ? fromISO(stsResult.nextPaycheckDate) : addDays(nextPayday, SAMPLE_PAY_DAYS)
  const events = [
    { dateLabel: shortDay(nextPayday), name: "Paycheck", delta: SAMPLE_PAYCHECK, balanceAfter: SAMPLE_PAYCHECK, lowest: false },
    ...(stsResult.timeline?.events ?? [])
      .filter((e) => e.date < toISODate(nextAfter))
      .map((e) => ({
        dateLabel: shortDay(fromISO(e.date)),
        name: e.name,
        delta: e.delta,
        balanceAfter: e.balanceAfter,
        lowest: false,
      })),
  ]
  // The tightest day: the last event on the engine's lowest date.
  let lowestName: string | null = null
  if (lowestISO) {
    const lowLabel = shortDay(fromISO(lowestISO))
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].dateLabel === lowLabel) {
        events[i].lowest = true
        lowestName = events[i].name
        break
      }
    }
  }

  // Paycheck Shield, exactly as the app computes it.
  const resilience = computePlanResilience({ ...inputs, today: nextPayday })
  const score = resilience.strengthScore
  const scenarios = SHOWN_SCENARIOS.map((label) => {
    const r = resilience.scenarioResults.find((x) => x.scenario.label === label)
    return { label, verdict: (r?.worstVerdict ?? "survives") as ScenarioVerdict }
  })

  const upcoming = SAMPLE_BILLS.map((b) => ({
    name: b.name,
    amount: b.amount,
    dateLabel: shortDate(addDays(nextPayday, b.offsetDays)),
  }))

  const debtLeft = SAMPLE_DEBTS.reduce((s, d) => s + d.balance, 0)
  const debtPaidPct = Math.round(((SAMPLE_STARTING_DEBT - debtLeft) / SAMPLE_STARTING_DEBT) * 100)

  // $450 from each of 26 paychecks a year, as a monthly amount.
  const monthlyDebtBudget = Math.round((SAMPLE_DEBT_PER_PAYCHECK * 26) / 12)
  const minimumsTotal = SAMPLE_DEBTS.reduce((s, d) => s + d.minimum_payment, 0)
  const extra = Math.max(0, monthlyDebtBudget - minimumsTotal)

  // Same start and labels as the app's Payoff Plan (AmortizationSchedule):
  // month 1 is this month, and the debt-free month is the last payment's.
  const start = new Date(today.getFullYear(), today.getMonth(), 1)
  const current = simulate(SAMPLE_DEBTS, "avalanche", 0, start, "rate")
  const planned = simulate(SAMPLE_DEBTS, "avalanche", extra, start, "rate")

  return {
    paycheck: SAMPLE_PAYCHECK,
    nextPayday,
    nextPaydayLabel: `${DAYS[nextPayday.getDay()]}, ${MONTHS[nextPayday.getMonth()]} ${nextPayday.getDate()}`,
    bills,
    debtPayment: SAMPLE_DEBT_PER_PAYCHECK,
    savings: SAMPLE_SAVINGS_PER_PAYCHECK,
    safeToSpend,
    upcoming,
    debtLeft,
    debtPaidPct,
    sts: {
      nextPaydayAfterLabel: shortDay(nextAfter),
      events,
      lowestName,
      lowestDateLabel: lowestISO ? shortDay(fromISO(lowestISO)) : null,
    },
    shield: {
      score,
      // Same thresholds as the app's Paycheck Shield page (PaycheckShieldView).
      rating: score >= 80 ? "Strong" : score >= 50 ? "OK" : "Vulnerable",
      scenarios,
    },
    plan: {
      monthlyDebtBudget,
      minimumsTotal,
      currentPathDate: monthLabel(start, current.months - 1),
      planDate: monthLabel(start, planned.months - 1),
      currentPathMonths: current.months,
      planMonths: planned.months,
      monthsSooner: current.months - planned.months,
      interestSaved: Math.round(current.totalInterest - planned.totalInterest),
    },
  }
}

export function formatUsd(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US")
}
