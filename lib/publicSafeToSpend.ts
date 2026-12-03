// lib/publicSafeToSpend.ts
//
// Dec 2 2026. The free, no-signup Safe to Spend calculator
// (/calculators/safe-to-spend). Safe to Spend is the app's most distinctive
// number, and until now nobody could see it without creating an account.
//
// This file does NOT do its own Safe to Spend math. It turns a few form
// fields into the same income/bill rows the app stores and hands them to the
// real engine, computeSafeToSpend (lib/safeToSpend.ts). The public tool and
// the signed-in app therefore always agree: same timeline, same "lowest point
// before payday" rule, same same-day ordering (bills before paychecks).
//
// Two translations are needed between "what a visitor types" and "what the
// engine expects":
//
//   1. Pay date. A visitor knows their NEXT payday. The engine needs a pay
//      schedule it can find both a past and a future paycheck on, and its
//      monthly projection only runs forward from the anchor date. So the
//      anchor is the PREVIOUS payday (next payday minus one pay period),
//      which lies on the same schedule.
//   2. Twice a month. The app's schedule types are weekly, biweekly and
//      monthly. "1st and 15th" is modeled as two monthly paychecks, one
//      anchored on each day -- exactly how a person would enter it in the app.
//
// The balance the visitor types is "right now," so it is passed as
// startingCash with today as its as-of date: anything due on or before today
// is treated as already out of that balance, never subtracted twice.

import { computeSafeToSpend, type SafeToSpendResult } from "./safeToSpend"
import type { CycleIncome, CycleBill } from "./paycheckCycles"

export type PublicPayFrequency = "weekly" | "biweekly" | "semimonthly" | "monthly"

export type PublicBill = { name: string; amount: number; dueDay: number }

export type PublicSafeToSpendInput = {
  balance: number
  paycheck: number
  frequency: PublicPayFrequency
  // YYYY-MM-DD. For "semimonthly" this is ignored in favor of the two days.
  nextPayday: string
  semimonthlyDays?: [number, number]
  bills: PublicBill[]
  today?: Date
}

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function clampDay(year: number, month: number, day: number): number {
  return Math.min(day, new Date(year, month + 1, 0).getDate())
}

// The most recent date on or before `today` that falls on day-of-month `day`
// (clamped for short months).
function lastOccurrenceOfDay(day: number, today: Date): string {
  const y = today.getFullYear()
  const m = today.getMonth()
  const thisMonth = new Date(y, m, clampDay(y, m, day))
  if (thisMonth <= new Date(y, m, today.getDate())) return iso(thisMonth)
  const pm = m === 0 ? 11 : m - 1
  const py = m === 0 ? y - 1 : y
  return iso(new Date(py, pm, clampDay(py, pm, day)))
}

// Previous payday on the same schedule as `nextPayday`.
export function previousPayday(nextPayday: string, frequency: "weekly" | "biweekly" | "monthly"): string {
  const d = new Date(nextPayday + "T00:00:00")
  if (frequency === "weekly") return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7))
  if (frequency === "biweekly") return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 14))
  // Monthly: the engine takes the day-of-month from the anchor itself, so the
  // anchor must keep the real day. Step back month by month to the nearest
  // earlier month that actually has that day (a payday on the 31st anchors
  // on Oct 31, not on a clamped Nov 30, or every later month would land on
  // the 30th). At most two steps back for any day.
  const day = d.getDate()
  let y = d.getFullYear()
  let m = d.getMonth()
  for (let i = 0; i < 12; i++) {
    m -= 1
    if (m < 0) {
      m = 11
      y -= 1
    }
    if (clampDay(y, m, day) === day) return iso(new Date(y, m, day))
  }
  return iso(new Date(y, m, clampDay(y, m, day)))
}

export function buildPublicIncome(input: PublicSafeToSpendInput, today: Date): CycleIncome[] {
  const amount = Math.max(0, Number(input.paycheck) || 0)
  if (amount <= 0) return []
  if (input.frequency === "semimonthly") {
    const [a, b] = input.semimonthlyDays ?? [1, 15]
    const days = Array.from(new Set([a, b].map((n) => Math.min(31, Math.max(1, Math.round(n) || 1)))))
    return days.map((day) => ({ amount, frequency: "monthly", next_pay_date: lastOccurrenceOfDay(day, today) }))
  }
  if (!input.nextPayday) return []
  return [{ amount, frequency: input.frequency, next_pay_date: previousPayday(input.nextPayday, input.frequency) }]
}

export function buildPublicBills(bills: PublicBill[]): (CycleBill & { name: string })[] {
  return bills
    .filter((b) => (Number(b.amount) || 0) > 0 && b.dueDay >= 1 && b.dueDay <= 31)
    .map((b) => ({
      name: (b.name || "").trim() || "Bill",
      amount: Number(b.amount) || 0,
      due_date: Math.round(b.dueDay),
      frequency: "monthly",
    }))
}

export function computePublicSafeToSpend(input: PublicSafeToSpendInput): SafeToSpendResult {
  const today = input.today ?? new Date()
  return computeSafeToSpend({
    income: buildPublicIncome(input, today),
    bills: buildPublicBills(input.bills),
    debts: [],
    goals: [],
    today,
    startingCash: Number(input.balance) || 0,
    startingCashAsOf: iso(today),
  })
}
