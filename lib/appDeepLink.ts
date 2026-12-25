// lib/appDeepLink.ts
// "Open this screen" links for the native app (Dec 25 2026).
//
// An App Store In-App Event must open a specific screen in the app, and until
// now the only custom-scheme link the app understood was the Google sign-in
// callback (com.dibeasi.paycheckplanner://auth-callback, see
// app/components/NativeInit.tsx). This adds a second, separate shape:
//
//   com.dibeasi.paycheckplanner://open/challenge
//
// The destination is looked up in a fixed list. Nothing from the link is ever
// used as a path, so a link built by someone else cannot send the app to a
// page, a query string or a site of their choosing -- an unknown name simply
// resolves to nothing and the app opens normally.
//
// iOS registers the scheme without a host (ios/App/App/Info.plist), so these
// links work in the App Store build that is already live. Android's intent
// filter only accepts the auth-callback host (AndroidManifest.xml), so there
// the link does nothing until a release adds an "open" host.
//
// Pure functions, no browser or plugin access -- see
// lib/__tests__/appDeepLink.test.ts.

export const APP_LINK_PREFIX = "com.dibeasi.paycheckplanner://open/"

// name in the link -> path in the app. Add a line to expose another screen.
export const APP_LINK_DESTINATIONS: Readonly<Record<string, string>> = {
  challenge: "/challenge",
  "safe-to-spend": "/safe-to-spend",
  "money-score": "/money-score",
  "paycheck-shield": "/paycheck-shield",
  university: "/university",
  dashboard: "/dashboard",
}

// Returns the in-app path for an "open" link, or null for anything else --
// including the auth callback, which NativeInit handles on its own and which
// must never be treated as a navigation.
export function resolveAppLink(url: string | null | undefined): string | null {
  if (!url) return null
  const m = /^com\.dibeasi\.paycheckplanner:\/\/open\/([a-z0-9-]+)\/?(?:[?#].*)?$/i.exec(url.trim())
  if (!m) return null
  const name = m[1].toLowerCase()
  if (!Object.prototype.hasOwnProperty.call(APP_LINK_DESTINATIONS, name)) return null
  return APP_LINK_DESTINATIONS[name]
}

// Whether to act on a link, given where the app is and what it has already
// followed.
//
// source "open": the OS just handed the link to a running app. Always follow
//   it (unless that screen is already showing) -- tapping the same event
//   twice should work twice.
// source "launch": the link the app process was started with, read back from
//   Capacitor. The native shell loads this web app from a remote URL, so every
//   full page load asks for it again and gets the same answer. Without the
//   alreadyFollowed check, someone who arrived from an event would be dragged
//   back to that screen on every later full page load.
export function shouldFollowAppLink(input: {
  source: "open" | "launch"
  url: string
  destination: string
  currentPath: string
  alreadyFollowed: string | null
}): boolean {
  if (input.currentPath === input.destination) return false
  if (input.source === "launch" && input.alreadyFollowed === input.url) return false
  return true
}
