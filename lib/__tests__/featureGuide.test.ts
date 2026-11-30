// lib/__tests__/featureGuide.test.ts
//
// Nov 30 2026. The feature guide (lib/featureGuide.ts) is what the Features
// page and the pricing table show. This checks that every plan label in it
// matches the gate the app actually enforces (lib/permissions.ts), and that
// the pricing table lists exactly the guide's features.
//
// Run with: npx tsx lib/__tests__/featureGuide.test.ts

import { FEATURE_GUIDE, type GuidePlan } from "../featureGuide"
import { FEATURE_GROUPS } from "../plans"
import {
  canUseAI,
  canUseAdvancedAnalytics,
  canUseAutopilot,
  canUseCameraCapture,
  canUseCharts,
  canUseCsvImport,
  canUseSnowball,
  getMaxDebts,
} from "../permissions"

let passed = 0
let failed = 0
function check(cond: boolean, label: string) {
  if (cond) passed++
  else {
    failed++
    console.error(`FAIL: ${label}`)
  }
}

const TIERS = ["free", "starter", "premium", "connected"] as const
const LOWEST: Record<GuidePlan, number> = { Free: 0, Momentum: 1, Accelerate: 2, Autopilot: 3 }

// The lowest tier a gate lets in.
function lowestTier(gate: (plan: string) => boolean): number {
  return TIERS.findIndex((t) => gate(t))
}

const GATES: Record<string, (plan: string) => boolean> = {
  "Snowball and Avalanche payoff": canUseSnowball,
  Charts: canUseCharts,
  "AI Money Assistant": canUseAI,
  "Statement import": canUseCsvImport,
  "Camera bill and paycheck capture": canUseCameraCapture,
  "Debt analytics": canUseAdvancedAnalytics,
  "PDF reports": canUseAdvancedAnalytics, // same premium/connected boundary as the amortization page
  "Plan Autopilot": canUseAutopilot,
  "Automatic credit card sync": canUseAutopilot,
  "Recurring-charge detector": canUseAutopilot,
}

const all = FEATURE_GUIDE.flatMap((s) => s.features)
const byName = new Map(all.map((f) => [f.name, f]))

for (const [name, gate] of Object.entries(GATES)) {
  const f = byName.get(name)
  check(!!f, `"${name}" is in the feature guide`)
  if (f) check(LOWEST[f.plan] === lowestTier(gate), `"${name}" is labeled ${f.plan}, matching its gate`)
}

// Every other feature is free in the app (no gate), so it must say Free.
for (const f of all) {
  if (!GATES[f.name] && !f.limits) check(f.plan === "Free", `"${f.name}" has no gate in the app, so it is labeled Free`)
}

// Debt limits match getMaxDebts (and the database trigger that mirrors it).
const debt = byName.get("Debt tracking")
check(!!debt?.limits, "debt tracking carries its per-plan limits")
if (debt?.limits) {
  check(debt.limits.free === `Up to ${getMaxDebts("free")}`, "Free debt limit matches")
  check(debt.limits.starter === `Up to ${getMaxDebts("starter")}`, "Momentum debt limit matches")
  check(getMaxDebts("premium") >= 999999 && debt.limits.premium === "Unlimited", "Accelerate is unlimited")
  check(getMaxDebts("connected") >= 999999 && debt.limits.connected === "Unlimited", "Autopilot is unlimited")
}

// The pricing table is the guide, section for section, plus Support.
const guideGroups = FEATURE_GROUPS.slice(0, FEATURE_GUIDE.length)
check(FEATURE_GROUPS.length === FEATURE_GUIDE.length + 1, "pricing table = guide sections + Support")
FEATURE_GUIDE.forEach((s, i) => {
  check(guideGroups[i]?.group === s.title, `pricing group ${i + 1} is "${s.title}"`)
  check(
    JSON.stringify(guideGroups[i]?.rows.map((r) => r.label)) === JSON.stringify(s.features.map((f) => f.name)),
    `pricing rows under "${s.title}" are the guide's features, in order`
  )
})
// A feature's own plan and every plan above it get a check; plans below don't.
for (const g of guideGroups) {
  for (const r of g.rows) {
    const f = byName.get(r.label)!
    if (f.limits) continue
    TIERS.forEach((t, i) => check(r[t] === i >= LOWEST[f.plan], `"${r.label}" ${t} cell`))
  }
}

console.log(`featureGuide: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
