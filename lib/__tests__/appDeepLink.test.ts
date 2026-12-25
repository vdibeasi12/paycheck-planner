// lib/__tests__/appDeepLink.test.ts
//
// Dec 25 2026. Pins the "open this screen" link rules (lib/appDeepLink.ts).
// The rules that matter most are the negative ones: the Google sign-in
// callback is never treated as a navigation, nothing in a link can choose an
// arbitrary destination, and a launch link is followed once, not on every
// later page load.
//
// Run with: npx tsx lib/__tests__/appDeepLink.test.ts

import { resolveAppLink, shouldFollowAppLink, APP_LINK_DESTINATIONS, APP_LINK_PREFIX } from "../appDeepLink"
import { isProtectedPath } from "../protectedRoutes"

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

const S = "com.dibeasi.paycheckplanner://"

// 1. The link the In-App Event uses.
check(resolveAppLink(S + "open/challenge") === "/challenge", "open/challenge resolves to /challenge")
check(resolveAppLink(APP_LINK_PREFIX + "challenge") === "/challenge", "APP_LINK_PREFIX builds a working link")
check(resolveAppLink(S + "open/challenge/") === "/challenge", "trailing slash accepted")
check(resolveAppLink(S + "open/Challenge") === "/challenge", "name is case-insensitive")
check(resolveAppLink("  " + S + "open/challenge  ") === "/challenge", "surrounding whitespace ignored")
check(resolveAppLink(S + "open/challenge?ref=event") === "/challenge", "a query string is dropped, not forwarded")
check(resolveAppLink(S + "open/safe-to-spend") === "/safe-to-spend", "hyphenated name resolves")

// 2. The auth callback is never a navigation.
check(resolveAppLink(S + "auth-callback?code=abc123") === null, "auth callback: null")
check(resolveAppLink(S + "auth-callback/open/challenge") === null, "auth callback with an open-looking path: null")
check(resolveAppLink(S + "open/auth-callback") === null, "auth-callback is not a destination name")

// 3. Nothing in the link can pick its own destination.
check(resolveAppLink(S + "open/admin") === null, "unlisted screen: null")
check(resolveAppLink(S + "open/challenge/../admin") === null, "path traversal: null")
check(resolveAppLink(S + "open//evil.example/x") === null, "protocol-relative host: null")
check(resolveAppLink(S + "open/https://evil.example") === null, "embedded URL: null")
check(resolveAppLink(S + "open/challenge%2F..%2Fadmin") === null, "encoded slash: null")
check(resolveAppLink(S + "open/") === null, "no name: null")
check(resolveAppLink(S + "open/__proto__") === null, "prototype key: null")
check(resolveAppLink(S + "open/constructor") === null, "inherited object key: null")
check(resolveAppLink("https://paycheckplanner.ai/open/challenge") === null, "https link: null")
check(resolveAppLink("com.dibeasi.paycheckplannerx://open/challenge") === null, "look-alike scheme: null")
check(resolveAppLink("x" + S + "open/challenge") === null, "scheme must start the string")
check(resolveAppLink("") === null && resolveAppLink(null) === null && resolveAppLink(undefined) === null, "empty input: null")

// 4. Every listed destination is a plain absolute in-app path.
for (const [name, path] of Object.entries(APP_LINK_DESTINATIONS)) {
  check(/^\/[a-z0-9-]+$/.test(path), `destination for ${name} is a single-segment in-app path`)
  check(resolveAppLink(S + "open/" + name) === path, `${name} round-trips`)
}

// 5. The event screen must work for someone who is not signed in.
check(!isProtectedPath("/challenge"), "/challenge is a public page")

// 6. When to follow.
const base = { url: S + "open/challenge", destination: "/challenge" }
check(
  shouldFollowAppLink({ ...base, source: "open", currentPath: "/dashboard", alreadyFollowed: null }),
  "open: followed"
)
check(
  shouldFollowAppLink({ ...base, source: "open", currentPath: "/dashboard", alreadyFollowed: base.url }),
  "open: followed again on a second tap of the same event"
)
check(
  !shouldFollowAppLink({ ...base, source: "open", currentPath: "/challenge", alreadyFollowed: null }),
  "open: not followed when that screen is already showing"
)
check(
  shouldFollowAppLink({ ...base, source: "launch", currentPath: "/", alreadyFollowed: null }),
  "launch: followed the first time"
)
check(
  !shouldFollowAppLink({ ...base, source: "launch", currentPath: "/dashboard", alreadyFollowed: base.url }),
  "launch: NOT followed again on a later page load (no dragging the user back)"
)
check(
  !shouldFollowAppLink({ ...base, source: "launch", currentPath: "/challenge", alreadyFollowed: null }),
  "launch: not followed when already there"
)
check(
  shouldFollowAppLink({ ...base, source: "launch", currentPath: "/", alreadyFollowed: S + "open/university" }),
  "launch: a different link than the one already followed is followed"
)

console.log(`appDeepLink: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
