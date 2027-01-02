// lib/__tests__/blogPitches.test.ts
//
// Jan 2 2027: blog posts double as product marketing. Run with:
//   npx tsx lib/__tests__/blogPitches.test.ts

import { readFileSync } from "node:fs"
import { join } from "node:path"
import { marked } from "marked"
import { getAllPosts, getPostBySlug } from "../blog"
import { PITCHES, pitchFor, pitchSignupHref, splitForInlinePitch } from "../blogPitches"
import { simulate } from "../payoffSimulate"
import sitemap from "../../app/sitemap"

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

const posts = getAllPosts()
for (const p of posts) {
  const pitch = pitchFor(p)
  if (p.pitch === "none") {
    check(pitch === null, `${p.slug}: no call-outs on a product announcement`)
    continue
  }
  check(!!pitch, `${p.slug}: has call-outs`)
  const html = marked.parse(p.content, { async: false }) as string
  const split = splitForInlinePitch(html)
  check(split !== null && split[0] + split[1] === html, `${p.slug}: inline note fits before a section heading`)
  check(split !== null && (split[0].match(/<h2/g) || []).length === 1, `${p.slug}: inline note comes after the first section`)
  for (const f of p.faqs ?? []) check(f.q.trim().endsWith("?") && f.a.length > 40, `${p.slug}: FAQ "${f.q}" is a real question and answer`)
}

// Copy only claims what exists, and names the plan for paid features.
for (const [key, p] of Object.entries(PITCHES)) {
  const all = [p.inline, p.headline, p.body, ...p.bullets].join(" ")
  check(/^[\x20-\x7e]*$/.test(all), `${key}: ASCII`)
  check(!/guarantee|risk-free|#1|best app/i.test(all), `${key}: no overclaims`)
  // Paid features (Jan 2027): snowball/avalanche and the debt-free date
  // (Payoff Plan page) and the AI assistant are Accelerate.
  if (/snowball|avalanche|AI Money Assistant|AI assistant|debt-free date|paid off|payoff date/i.test(all)) check(/Accelerate/.test(all), `${key}: paid feature names its plan`)
  check(p.bullets.length === 3, `${key}: three bullets`)
}
check(pitchSignupHref("a b") === "/signup?utm_source=blog&utm_medium=article&utm_campaign=a%20b", "sign-up link carries the post")

// The credit card article's table matches the app's own payoff engine.
const cc = getPostBySlug("how-long-to-pay-off-credit-card-debt")!
check(!!cc.faqs && cc.faqs.length >= 3 && cc.updatedAt === "2027-01-02", "credit card post: FAQs and updated date")
const start = new Date(2027, 0, 15)
for (const [bal, pay, months, interest] of [
  [2000, 100, 26, 514], [5000, 200, 34, 1750], [5000, 300, 21, 1022], [10000, 500, 26, 2571], [10000, 300, 52, 5596],
] as const) {
  const r = simulate([{ id: "c", name: "card", balance: bal, interest_rate: 22, minimum_payment: pay }], "avalanche", 0, start) as { months: number; totalInterest: number }
  check(r.months === months && Math.round(r.totalInterest) === interest, `table: $${bal} at $${pay}/mo = ${months} months, $${interest}`)
  check(cc.content.includes(`${months} months, $${interest.toLocaleString("en-US")}`), `table cell present for $${bal} at $${pay}`)
}

// Sitemap and structured data.
const entry = sitemap().find((e) => e.url.endsWith("/blog/how-long-to-pay-off-credit-card-debt"))
check(!!entry && new Date(entry.lastModified as Date).toISOString().startsWith("2027-01-02"), "sitemap uses the updated date")
const root = join(__dirname, "..", "..")
const sd = readFileSync(join(root, "app/components/StructuredData.tsx"), "utf8")
check(sd.includes("apps.apple.com/app/id6802859732") && sd.includes("x.com/PaycheckPlanner") && sd.includes("alternateName"), "brand schema lists every profile")
check(readFileSync(join(root, "app/layout.tsx"), "utf8").includes('title: "Paycheck Planner App - '), "home title says App")
check(readFileSync(join(root, "app/page.tsx"), "utf8").includes("<PopularGuides />"), "homepage links the guides")

console.log(`blogPitches: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
