// Jan 2 2027 (audit Phase 1): the five-destination sidebar must keep every
// page the old 18-link sidebar reached. This reads Sidebar.tsx and checks
// each old link is still there, that Survival Mode and the demo AI page now
// redirect instead of rendering, and that the new hub pages are protected.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { isProtectedPath } from "../protectedRoutes"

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
const sidebar = readFileSync(join(root, "app/components/Sidebar.tsx"), "utf8")
const OLD_LINKS = [
  "/dashboard", "/safe-to-spend", "/bills-debts", "/calendar", "/income", "/amortization",
  "/paycheck-shield", "/paycheck-autopilot", "/plan-drift", "/goals", "/achievements", "/money-score",
  "/insights", "/analytics", "/blog", "/university",
]
for (const href of OLD_LINKS) check(sidebar.includes(`href: "${href}"`), `sidebar still links ${href}`)
for (const href of ["/debt", "/progress", "/account"]) check(sidebar.includes(`href: "${href}"`), `sidebar links the ${href} destination`)
check(!sidebar.includes('href: "/survival-mode"'), "Survival Mode is no longer a nav link")

const survival = readFileSync(join(root, "app/survival-mode/page.tsx"), "utf8")
check(survival.includes('redirect("/safe-to-spend#balances")'), "/survival-mode redirects to the balances section")
const demo = readFileSync(join(root, "app/ai-recommendations/page.tsx"), "utf8")
check(demo.includes('redirect("/ai-chat")') && !/45000|mockRecommendations/.test(demo), "/ai-recommendations redirects and holds no demo data")

const sts = readFileSync(join(root, "app/safe-to-spend/page.tsx"), "utf8")
check(sts.includes('id="balances"') && sts.includes("<CashBalanceEditor"), "the balance editor lives on Safe to Spend")

check(isProtectedPath("/debt") && isProtectedPath("/progress"), "hub pages require sign-in")
check(!isProtectedPath("/debt-payoff-plans"), "public /debt-payoff-plans is not swept up by /debt")

console.log(`navCoverage: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
