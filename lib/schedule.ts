export type Frequency = "weekly" | "biweekly" | "semimonthly" | "monthly" | "quarterly" | "annual"

// Jan 2 2027 (audit Phase 2; Vince approved): "semimonthly" -- paid on two
// fixed days every month (the 1st and 15th, the 15th and the last day, the
// 5th and 20th...). The first day comes from the row's next_pay_date, the
// second from income.second_pay_day (1-31; 31 means "the last day of the
// month" and is clamped like any other day, so it lands on Feb 28/29).
// A row saved without a second day (older rows, a failed write) falls back
// to the day 15 days away from the first, so a twice-a-month row is never
// silently treated as once a month.
export function semimonthlyDays(anchorDay: number, secondPayDay?: number | null): [number, number] {
  const a = Math.min(31, Math.max(1, Math.round(anchorDay)))
  let b = secondPayDay != null && Number.isFinite(Number(secondPayDay)) ? Math.round(Number(secondPayDay)) : NaN
  if (!(b >= 1 && b <= 31) || b === a) b = a <= 15 ? a + 15 : a - 15
  return a < b ? [a, b] : [b, a]
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

// Clamps a day-of-month to whatever the last real day of that month actually is
// (e.g. day 31 in February becomes 28 or 29).
function clampDay(year: number, month: number, day: number): number {
  const lastDay = new Date(year, month + 1, 0).getDate()
  return Math.min(day, lastDay)
}

// CRITICAL FIX (Sep 11 2026, found in a full-codebase audit): weekly and
// biweekly dates used to be stepped with `date.getTime() + n * 86400000`.
// That is ABSOLUTE-time arithmetic, and a local calendar day is not always
// 86,400,000 ms -- it is 23 or 25 hours on the two days a year the clocks
// change. Stepping from a local midnight therefore drifted to 23:00 the
// previous day (fall back) or 01:00 (spring forward), and the drift is
// cumulative across a year of steps.
//
// The damage was not cosmetic. With a biweekly paycheck anchored 2026-01-02
// in America/New_York, the occurrence due 2026-07-31 drifted to 23:00 on
// 07-30... and then failed the `current <= monthEnd` test against local
// midnight, so it was dropped entirely: an ENTIRE PAYCHECK vanished from
// July, and Safe to Spend reported a shortfall that did not exist. Two rows
// describing the same real pay schedule from different anchor dates also
// disagreed with each other.
//
// Calendar arithmetic via the Date(y, m, d + n) constructor always lands on
// the same local wall-clock time, so it is immune to this.
function addCalendarDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
}

// Whole days between two local midnights. Rounds because a DST crossing makes
// the span 23 or 25 hours; the error is at most an hour, never half a day.
function daysApart(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY)
}

function ordinal(n: number): string {
  if (n >= 31) return "last day"
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`
}

// Plain-words schedule for lists and the AI's client file, e.g. "every 2
// weeks" or "twice a month (the 1st and 15th)". Unknown values are shown
// as stored rather than guessed.
export function payScheduleLabel(
  frequency: string | null | undefined,
  nextPayDate?: string | null,
  secondPayDay?: number | null
): string {
  switch (frequency) {
    case "weekly":
      return "every week"
    case "biweekly":
      return "every 2 weeks"
    case "semimonthly": {
      const anchor = nextPayDate ? new Date(nextPayDate + "T00:00:00") : null
      if (!anchor || isNaN(anchor.getTime())) return "twice a month"
      const [a, b] = semimonthlyDays(anchor.getDate(), secondPayDay)
      return `twice a month (the ${ordinal(a)} and ${ordinal(b)})`
    }
    case "monthly":
      return "monthly"
    case "quarterly":
      return "quarterly"
    case "annual":
      return "yearly"
    default:
      return frequency || ""
  }
}

/**
 * Returns every occurrence (as 'YYYY-MM-DD' strings) of a recurring item that
 * falls within the given calendar month, projected from a single anchor date.
 *
 * - weekly/biweekly: recur every 7 or 14 days from the anchor, regardless of
 *   calendar-month boundaries.
 * - monthly/quarterly/annual: recur on the same day-of-month (clamped for
 *   short months) every 1/3/12 months from the anchor.
 * - semimonthly: two fixed days every month (see semimonthlyDays).
 *
 * `month` is 0-indexed to match JS Date's convention.
 */
export function occurrencesInMonth(
  anchorDate: string | null | undefined,
  frequency: Frequency,
  year: number,
  month: number,
  // Only read for "semimonthly" -- see semimonthlyDays above.
  secondPayDay?: number | null
): string[] {
  if (!anchorDate) return []
  const anchor = new Date(anchorDate + "T00:00:00")
  if (isNaN(anchor.getTime())) return []

  // Twice a month: both days in EVERY month, like a bill's due day. A
  // fixed-calendar schedule has no reason to stop at the anchor month, and
  // projecting backward is what lets Safe to Spend find the paycheck that
  // already landed this cycle (weekly/biweekly project backward too).
  // Clamping can make the two days collide in a short month (the 29th and
  // 31st in February both become the 28th); each is still a real paycheck,
  // so both are returned.
  if (frequency === "semimonthly") {
    const [d1, d2] = semimonthlyDays(anchor.getDate(), secondPayDay)
    return [d1, d2].map((d) => toISODate(new Date(year, month, clampDay(year, month, d))))
  }

  if (frequency === "weekly" || frequency === "biweekly") {
    const intervalDays = frequency === "weekly" ? 7 : 14
    const monthStart = new Date(year, month, 1)
    const monthEnd = new Date(year, month + 1, 0)

    let current: Date
    if (anchor <= monthStart) {
      const stepsNeeded = Math.ceil(daysApart(anchor, monthStart) / intervalDays)
      current = addCalendarDays(anchor, stepsNeeded * intervalDays)
    } else {
      current = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())
      while (current > monthStart) {
        const prev = addCalendarDays(current, -intervalDays)
        if (prev < monthStart) break
        current = prev
      }
    }

    const results: string[] = []
    while (current <= monthEnd) {
      if (current >= monthStart) results.push(toISODate(current))
      current = addCalendarDays(current, intervalDays)
    }
    return results
  }

  // monthly / quarterly / annual: same day-of-month, every N months.
  const stepMonths = frequency === "monthly" ? 1 : frequency === "quarterly" ? 3 : 12
  const anchorDay = anchor.getDate()
  const anchorMonthIndex = anchor.getFullYear() * 12 + anchor.getMonth()
  const targetMonthIndex = year * 12 + month

  const diffMonths = targetMonthIndex - anchorMonthIndex
  if (diffMonths < 0) return []
  if (diffMonths % stepMonths !== 0) return []

  const day = clampDay(year, month, anchorDay)
  return [toISODate(new Date(year, month, day))]
}

/**
 * Same idea for bills, which only ever have a day-of-month (no anchor date
 * needed) and always recur monthly today.
 */
export function billOccurrenceInMonth(dueDay: number, year: number, month: number): string {
  const day = clampDay(year, month, dueDay)
  return toISODate(new Date(year, month, day))
}
