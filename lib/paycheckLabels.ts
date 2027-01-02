// lib/paycheckLabels.ts
// Jan 2 2027 (audit Phase 3): one set of words for the two ways the app
// judges a paycheck, so Paycheck Shield, "Then what" and If This Paycheck
// Could Talk all say the same thing. "This paycheck alone" is the paycheck
// against the bills and debts due in its own pay period (lib/
// paycheckCapacity.ts). "With your cash" adds the money already in checking
// (planResilience.ts's cycleVerdict) -- the view Safe to Spend uses.
// Colors live in app/components/paycheckTones.ts: Tailwind only scans app/.

import type { CapacityLevel } from "./paycheckCapacity"
import type { ScenarioVerdict } from "./planResilience"

export const ALONE_HEADING = "This paycheck alone"
export const WITH_CASH_HEADING = "With your cash"

export const ALONE_LABEL: Record<CapacityLevel, string> = {
  very_tight: "Very tight",
  moderate: "Moderate",
  healthy: "Healthy",
}

export const WITH_CASH_LABEL: Record<ScenarioVerdict, string> = {
  survives: "Covered",
  tight: "Tight",
  breaks: "Short",
}

// Bills and debts in a pay period fall after the previous paycheck and on or
// before this one (the engine's window is windowStart exclusive, date
// inclusive), so the first day shown is the day after windowStart.
export function periodStart(windowStart: string): string {
  const d = new Date(windowStart + "T00:00:00")
  d.setDate(d.getDate() + 1)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}
