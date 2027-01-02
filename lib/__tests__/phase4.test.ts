// lib/__tests__/phase4.test.ts
//
// Jan 2 2027 (audit Phase 4): activation tracking, the 30-day retention
// wording, the session policy and the Autopilot tagline. Run with:
//
//   npx tsx lib/__tests__/phase4.test.ts

import { readFileSync } from "node:fs"
import { join } from "node:path"
import { ONBOARDING_STEPS, isOnboardingStep, cleanPlacement, ACTIVATION_TRACKING_START } from "../activationEvents"
import { TIERS } from "../plans"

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
const root = join(__dirname, "..", "..")
const read = (f: string) => readFileSync(join(root, f), "utf8")

// --- Event validation -------------------------------------------------------
check(ONBOARDING_STEPS.join(",") === "paycheck,balance,bills,debts_goal", "four setup steps, in order")
for (const s of ONBOARDING_STEPS) check(isOnboardingStep(s), `step "${s}" accepted`)
for (const bad of ["", "Paycheck", "drop table", 3, null, undefined]) check(!isOnboardingStep(bad), `step ${JSON.stringify(bad)} rejected`)
check(cleanPlacement("Unlock_Charts") === "unlock_charts", "placement lowercased")
check(cleanPlacement("home_paywall_card") === "home_paywall_card", "placement kept")
check(cleanPlacement("a b") === null && cleanPlacement("<script>") === null && cleanPlacement(5) === null, "bad placements rejected")
check(cleanPlacement("x".repeat(80))?.length === 40, "placement capped at 40 characters")
check(/^\d{4}-\d{2}-\d{2}$/.test(ACTIVATION_TRACKING_START), "tracking start is a date")

// --- Where events are recorded ---------------------------------------------
const trackRoute = read("app/api/track/route.ts")
check(/SIGNED_IN_EVENTS\.has\(eventName\) && !userId/.test(trackRoute), "activation events need a signed-in user")
check(/isOnboardingStep\(body\.step\)/.test(trackRoute) && /cleanPlacement\(body\.placement\)/.test(trackRoute), "track route validates step and placement")

const chat = read("app/api/chat/route.ts")
const chatTrack = chat.slice(chat.indexOf("AI_QUESTION_ASKED, {"), chat.indexOf("AI_QUESTION_ASKED, {") + 120)
check(chatTrack.includes("fromStarter") && !/message|question|content/.test(chatTrack), "AI event records no question text")

const welcome = read("app/welcome/page.tsx")
for (const s of ONBOARDING_STEPS) check(welcome.includes(`trackOnboardingStep("${s}"`), `setup tracks "${s}"`)
for (const f of ["app/dashboard/page.tsx", "app/safe-to-spend/page.tsx"]) {
  check(read(f).includes("trackOnce(FIRST_SAFE_TO_SPEND_VIEWED"), `${f} records the first Safe to Spend view`)
}
check(read("app/api/paycheck-autopilot/decide/route.ts").includes("AUTOPILOT_PLAN_APPROVED"), "Autopilot approvals recorded")
check(/trackUpgradePrompt\("viewed"/.test(read("app/components/PaywallOverlay.tsx")) && /trackUpgradePrompt\("clicked"/.test(read("app/components/PaywallOverlay.tsx")), "paywall overlay tracks seen and clicked")
check(/trackUpgradePrompt\("viewed"/.test(read("app/components/PaywallCard.tsx")), "paywall card tracks seen")
check(read("app/api/admin/funnels/route.ts").includes("activation"), "admin funnel API returns activation")
check(read("app/admin/page.tsx").includes("funnels?.activation"), "admin page shows activation")

// --- Retention, sessions, security contact ---------------------------------
const security = read("app/security/page.tsx")
const privacy = read("app/privacy/page.tsx")
check((security.match(/30 days/g) || []).length >= 2, "security page states 30 days")
check(/within 30 days/.test(privacy), "privacy policy states 30 days")
check(/within 30 days/.test(read("app/account/delete-info/page.tsx")), "delete-info states 30 days")
check(!/limited period before being overwritten/.test(privacy), "privacy no longer says 'a limited period'")
check(security.includes("Sessions and devices") && security.includes("Sign out of all devices"), "security page has the session policy")
check(security.includes("Reporting a security issue") && security.includes("mailto:support@paycheckplanner.ai"), "security page has a report contact")
check(!/SOC ?2|ISO ?27001|audited/i.test(security), "security page makes no audit claims")

const signout = read("app/auth/signout/route.ts")
check(/scope: "global"/.test(signout) && /isSameOrigin\(request\)/.test(signout), "sign out everywhere, same-origin only")
check(read("app/account/page.tsx").includes("everywhere: true"), "Account page has Sign out of all devices")

// --- Pricing wording ---------------------------------------------------------
const autopilot = TIERS.find((t) => t.id === "connected")!
check(!/runs itself/i.test(autopilot.tagline), "Autopilot tagline no longer says it runs itself")
check(/balances and debts current/.test(autopilot.tagline), "Autopilot tagline says what it does")

console.log(`phase4: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
