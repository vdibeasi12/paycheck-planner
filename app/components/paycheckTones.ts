// Colors for the two paycheck labels in lib/paycheckLabels.ts. Kept under
// app/ because tailwind.config.js only scans app/ for class names.

import type { CapacityLevel } from "@/lib/paycheckCapacity"
import type { ScenarioVerdict } from "@/lib/planResilience"

export const ALONE_TONE: Record<CapacityLevel, { dot: string; text: string }> = {
  very_tight: { dot: "bg-red-400", text: "text-red-400" },
  moderate: { dot: "bg-amber-400", text: "text-amber-400" },
  healthy: { dot: "bg-emerald-500", text: "text-brand" },
}

export const WITH_CASH_TONE: Record<ScenarioVerdict, { dot: string; text: string; chip: string }> = {
  survives: { dot: "bg-emerald-500", text: "text-brand", chip: "border-brand-light bg-brand-light text-brand" },
  tight: { dot: "bg-amber-400", text: "text-amber-400", chip: "border-amber-500/30 bg-amber-500/10 text-amber-400" },
  breaks: { dot: "bg-red-400", text: "text-red-400", chip: "border-red-500/30 bg-red-500/10 text-red-400" },
}
