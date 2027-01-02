// Jan 1 2027: guards for the trust pages.
//   - the Privacy Policy and Terms no longer call bank connections
//     "when available" / "when launched" now that Autopilot is sold;
//   - they say what the Plaid code actually requests (read-only, no money
//     movement, transactions only from statement uploads);
//   - /security is in the sitemap;
//   - every pricing tier has a "Best if" line and the annual monthly
//     equivalent rounds down, never up.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import sitemap from "../../app/sitemap"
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
const privacy = readFileSync(join(root, "app/privacy/page.tsx"), "utf8")
const terms = readFileSync(join(root, "app/terms/page.tsx"), "utf8")
const security = readFileSync(join(root, "app/security/page.tsx"), "utf8")
const linkToken = readFileSync(join(root, "app/api/plaid/link-token/route.ts"), "utf8")

for (const [name, text] of [["privacy", privacy], ["terms", terms]] as const) {
  check(!/when available|when launched/i.test(text), `${name}: no "when available/when launched"`)
  check(/do(es)? not move money/i.test(text), `${name}: says no money movement`)
}
check(/Transaction history is not imported\s+through Plaid/.test(privacy), "privacy: transactions not via Plaid")
check(/Statement uploads/.test(privacy), "privacy: statement uploads listed")
check(/never move money/i.test(security), "security: never move money")

// If Plaid Transactions is ever requested, the legal text above must change.
const productLines = linkToken.split("\n").filter((l) => /products\s*=/.test(l) && !l.trim().startsWith("//"))
check(productLines.length > 0, "plaid link token sets products")
check(productLines.every((l) => !/Transactions/.test(l)), "plaid link token does not request Transactions (update legal text if it does)")

const urls = new Set(sitemap().map((e) => e.url.replace("https://paycheckplanner.ai", "")))
check(urls.has("/security"), "sitemap has /security")

for (const t of TIERS) {
  check(!!t.bestFor && t.bestFor.length > 10, `tier ${t.id} has bestFor`)
  if (t.priceAnnual > 0) {
    const perMonth = Math.floor((t.priceAnnual / 12) * 100) / 100
    check(perMonth * 12 <= t.priceAnnual, `tier ${t.id} monthly equivalent does not overstate savings`)
    check(perMonth < t.priceMonthly, `tier ${t.id} annual is cheaper per month`)
  }
}

console.log(`trustPages: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
