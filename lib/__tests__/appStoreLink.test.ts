// lib/__tests__/appStoreLink.test.ts
//
// Dec 25 2026. Pins the Apple campaign-link rules (lib/appStoreLink.ts) and
// the one line every email footer now carries (lib/emailFooter.ts). The rule
// that matters most: with no provider token the App Store URL must go out
// exactly as it did before, and nothing off a query string may reach the
// redirect target unsanitized.
//
// Run with: npx tsx lib/__tests__/appStoreLink.test.ts

import { appStoreUrlFor, campaignToken, CAMPAIGN_TOKEN_MAX } from "../appStoreLink"
import { appLine, addressLine } from "../emailFooter"

let passed = 0
let failed = 0

function check(cond: boolean, label: string) {
  if (cond) {
    passed++
  } else {
    failed++
    console.error(`FAIL: ${label}`)
  }
}

const BASE = "https://apps.apple.com/app/id6802859732"

// 1. No provider token: URL unchanged, whatever the source.
check(appStoreUrlFor(BASE, "", "youtube") === BASE, "no provider token: plain URL")
check(appStoreUrlFor(BASE, "   ", "youtube") === BASE, "blank provider token: plain URL")
check(appStoreUrlFor(BASE, "abc123", "youtube") === BASE, "non-numeric provider token: plain URL")
check(appStoreUrlFor(BASE, "12&x=1", "youtube") === BASE, "provider token with URL characters: plain URL")

// 2. Provider token set: pt, ct and mt=8 are appended.
check(
  appStoreUrlFor(BASE, "118234567", "youtube") === BASE + "?pt=118234567&ct=youtube&mt=8",
  "campaign link built from provider token and source"
)
check(
  appStoreUrlFor(BASE, " 118234567 ", "footer") === BASE + "?pt=118234567&ct=footer&mt=8",
  "provider token is trimmed"
)

// 3. No usable source: plain URL (Apple would file it under a junk campaign).
check(appStoreUrlFor(BASE, "118234567", "unknown") === BASE, "unknown source: plain URL")
check(appStoreUrlFor(BASE, "118234567", "") === BASE, "empty source: plain URL")
check(appStoreUrlFor(BASE, "118234567", "&&&") === BASE, "source with no safe characters: plain URL")

// 4. App not live: nothing to link to.
check(appStoreUrlFor("", "118234567", "youtube") === "", "empty base URL stays empty")

// 5. Sanitizing: only letters, digits, dash, underscore; capped at 40.
check(campaignToken("daily-yield_short1") === "daily-yield_short1", "safe token passes through")
check(campaignToken("you tube&ct=evil#frag") === "youtubectevilfrag", "URL characters are stripped")
check(campaignToken("x".repeat(60)).length === CAMPAIGN_TOKEN_MAX, "token capped at 40 characters")
check(
  appStoreUrlFor(BASE, "118234567", "a&pt=999") === BASE + "?pt=118234567&ct=apt999&mt=8",
  "a source cannot inject a second pt parameter"
)

// 6. Email footer: every template that ends in addressLine() carries the app line.
check(appLine().includes('href="https://paycheckplanner.ai/app?s=email"'), "app line links to /app?s=email")
check(addressLine().startsWith(appLine()), "addressLine() leads with the app line")
check(addressLine().includes("Bloomingdale, IL 60108"), "postal address still present")
check(!/[^\x00-\x7F]/.test(addressLine()), "footer is pure ASCII")

console.log(`appStoreLink: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
