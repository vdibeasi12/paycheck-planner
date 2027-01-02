// lib/paycheckRows.ts
// Jan 2 2027 (audit Phase 3, R5): the rows on the Paychecks page (Paycheck
// Shield). The audit found the page scoring the plan "100/100 Strong" above
// six paychecks marked "Very Tight" in red. Both were right -- the score
// counts the cash already in checking, the rows counted each paycheck on its
// own -- but nothing on screen said which was which.
//
// Every row now carries BOTH answers, each labeled:
//   - alone:    this paycheck against the bills and debts due in its pay
//               period, on its own (lib/paycheckCapacity.ts, unchanged)
//   - withCash: the real running balance once this paycheck lands, starting
//               from the cash on hand (planResilience.ts's cycleVerdict,
//               unchanged -- the same verdict "Then what" already shows)
// plus one suggested next step, picked from results the page already has
// (the Strengthen This Paycheck previews and the stress test). No new money
// math: every figure here is a field the engine already produced, or the
// same one-line addition Strengthen This Paycheck already shows.

import type { PaycheckCycle } from "./paycheckCycles"
import { capacityForCycle, type CapacityLevel } from "./paycheckCapacity"
import {
  cycleVerdict,
  itemsInCycleWindow,
  type ForecastItem,
  type ScenarioResult,
  type ScenarioVerdict,
} from "./planResilience"

type NamedBill = { id?: string; name: string; amount: number; due_date: number | null }
type NamedDebt = { id?: string; name: string; amount: number; due_date: number | null }

export type PaycheckFix =
  // With your cash the paycheck comes up short or gets tight, and a bill in
  // its pay period could move to the next one. balanceAfterFix is the
  // running balance plus that bill -- the same preview Strengthen This
  // Paycheck shows ("cushion would become ...").
  | { kind: "move_bill"; name: string; amount: number; balanceAfterFix: number }
  // No bill to move, but this pay period carries a goal contribution.
  | { kind: "pause_goal"; amount: number; balanceAfterFix: number }
  // The money carried into this pay period is already negative because an
  // earlier paycheck came up short -- fixing that one fixes this one too.
  | { kind: "earlier_shortfall"; firstShortDate: string }
  // Only debt minimums in the way -- those belong to the payoff plan.
  | { kind: "debt_minimums"; amount: number }
  // Covered with your cash, but a stress-test surprise in this pay period
  // would make it come up short. The mildest such surprise is named.
  | { kind: "watch"; scenarioLabel: string }
  // Covered, and it survives every surprise the stress test tries.
  | { kind: "none"; scenarioCount: number }

export type PaycheckRow = {
  date: string
  // The day after the previous paycheck: the pay period runs
  // windowStart (exclusive) to date (inclusive), same as the engine.
  windowStart: string
  amount: number
  committed: number
  items: ForecastItem[]
  alone: { level: CapacityLevel; pct: number; cushion: number }
  withCash: { verdict: ScenarioVerdict; balanceAfter: number }
  fix: PaycheckFix
}

function pickFix<B extends NamedBill, D extends NamedDebt>(
  cycle: PaycheckCycle,
  verdict: ScenarioVerdict,
  bills: B[],
  debts: D[],
  scenarioResults: ScenarioResult[],
  firstShortDate: string | null
): PaycheckFix {
  // runningBalance - cushion is the balance carried in from the previous
  // paycheck, the same figure planResilience.ts's stress test starts from.
  if (verdict !== "survives" && firstShortDate && cycle.runningBalance - cycle.cushion < 0) {
    return { kind: "earlier_shortfall", firstShortDate }
  }
  if (verdict !== "survives") {
    const billsInWindow = itemsInCycleWindow(cycle, bills).sort((a, b) => b.amount - a.amount)
    if (billsInWindow.length > 0) {
      const b = billsInWindow[0]
      return { kind: "move_bill", name: b.name, amount: b.amount, balanceAfterFix: cycle.runningBalance + b.amount }
    }
    if (cycle.goalContribution > 0) {
      return {
        kind: "pause_goal",
        amount: cycle.goalContribution,
        balanceAfterFix: cycle.runningBalance + cycle.goalContribution,
      }
    }
    if (itemsInCycleWindow(cycle, debts).length > 0) return { kind: "debt_minimums", amount: cycle.debtsDue }
  }

  // Scenarios are listed mildest-first within each kind (DEFAULT_SCENARIOS),
  // so the first one that breaks this paycheck is the one worth naming.
  for (const r of scenarioResults) {
    const c = r.cycles.find((x) => x.date === cycle.date)
    if (c && c.verdict === "breaks") return { kind: "watch", scenarioLabel: r.scenario.label }
  }
  return { kind: "none", scenarioCount: scenarioResults.length }
}

export function buildPaycheckRows<B extends NamedBill, D extends NamedDebt>(
  cycles: PaycheckCycle[],
  bills: B[],
  debts: D[],
  scenarioResults: ScenarioResult[],
  limit = 4
): PaycheckRow[] {
  let firstShortDate: string | null = null
  return cycles.slice(0, limit).map((cycle) => {
    const capacity = capacityForCycle(cycle)
    const verdict = cycleVerdict(cycle)
    const fix = pickFix(cycle, verdict, bills, debts, scenarioResults, firstShortDate)
    if (verdict === "breaks" && !firstShortDate) firstShortDate = cycle.date
    const items: ForecastItem[] = [...itemsInCycleWindow(cycle, bills), ...itemsInCycleWindow(cycle, debts)]
      .map((i) => ({ name: i.name, amount: i.amount, occurrenceDate: i.occurrenceDate }))
      .sort((a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate))
    return {
      date: cycle.date,
      windowStart: cycle.windowStart,
      amount: cycle.amount,
      committed: capacity.committed,
      items,
      alone: { level: capacity.level, pct: capacity.capacityPct, cushion: cycle.cushion },
      withCash: { verdict, balanceAfter: cycle.runningBalance },
      fix,
    }
  })
}
