// lib/appStoreLink.ts
// Apple campaign links for the App Store listing (Dec 25 2026).
//
// With a provider token (pt) and a campaign token (ct) on the App Store URL,
// App Store Connect -> Analytics -> Sources -> Campaigns reports impressions,
// installs and sales PER CAMPAIGN, so /app?s=youtube and /app?s=tiktok can be
// compared on actual installs, not only on clicks (which is all the
// app_link_opened event in app/app/route.ts can see).
//
// Pure functions, no environment access, so the rules are testable -- see
// lib/__tests__/appStoreLink.test.ts. app/app/route.ts supplies the values.

// Apple caps a campaign token at 40 characters.
export const CAMPAIGN_TOKEN_MAX = 40

// The source comes straight off a query string, so it is reduced to letters,
// digits, dash and underscore before it is put on a URL we redirect to.
export function campaignToken(source: string): string {
  return (source || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, CAMPAIGN_TOKEN_MAX)
}

// baseUrl: the plain listing URL ("" means the iOS app is not live).
// providerToken: the numeric "pt" value from the campaign link generator in
//   App Store Connect. Not a secret. Anything that is not all digits is
//   treated as unset.
// source: the /app?s= value.
//
// Returns the plain listing URL whenever a campaign link cannot be built --
// Apple ignores ct without pt, so a half-tagged URL would only be noise.
export function appStoreUrlFor(baseUrl: string, providerToken: string, source: string): string {
  if (!baseUrl) return ""
  const pt = (providerToken || "").trim()
  if (!/^[0-9]+$/.test(pt)) return baseUrl
  const ct = campaignToken(source)
  if (!ct || ct === "unknown") return baseUrl
  return `${baseUrl}?pt=${pt}&ct=${ct}&mt=8`
}
