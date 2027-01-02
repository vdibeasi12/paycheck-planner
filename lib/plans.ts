// lib/plans.ts
// Single source of truth for branding, pricing tiers, Stripe price IDs,
// and the feature comparison matrix. Import this anywhere you show plans
// so pricing, checkout, and gating never drift apart.

import { FEATURE_GUIDE, type GuidePlan, type Feature as GuideFeature } from "./featureGuide";

export const BRAND = {
  product: "Paycheck Planner",
  company: "DiBeasi Global Investments LLC", // DBA: "Paycheck Planner"
  supportEmail: "support@paycheckplanner.ai",
  domain: "paycheckplanner.ai",
} as const;

export type TierId = "free" | "starter" | "premium" | "connected";

export type Tier = {
  id: TierId;
  name: string;
  tagline: string;
  priceMonthly: number; // USD per month
  priceAnnual: number; // USD billed once per year
  highlight?: boolean;
  cta: string;
  stripe: { monthly?: string; annual?: string }; // Stripe price IDs
  // RevenueCat *package* identifiers within the app's default offering (Web
  // & Android don't use these -- Stripe only). These are picked here as the
  // agreed naming convention; when you build the offering in RevenueCat,
  // name the packages to match exactly, and make sure each maps to an App
  // Store Connect subscription product that grants this tier's entitlement
  // (see TIER_ENTITLEMENTS below).
  iap?: { monthly?: string; annual?: string };
  // Nov 30 2026: the three or four things that plan adds, shown on its
  // pricing card. Before this the cards showed only a tagline and a price,
  // so what Accelerate and Autopilot actually add was only visible in the
  // comparison table further down the page. Keep these in step with
  // FEATURE_GROUPS below and with lib/permissions.ts.
  highlights?: string[];
  // Jan 1 2027: one plain sentence on who the plan is for, shown on the
  // pricing card as "Best if ...". The highlights say what a plan adds; this
  // says why someone would pick it over the plan below it.
  bestFor?: string;
};

// Flip to true to launch the Autopilot (Plaid bank-sync) tier publicly.
// While false, the tier still exists for checkout/webhook wiring and keeps its
// Stripe price IDs, but it is hidden on the pricing page. Keep this false until
// the Plaid sync is fully built and ready to sell.
export const AUTOPILOT_LIVE = true;

export const TIERS: Tier[] = [
  {
    id: "free",
    name: "Free",
    tagline: "See where every dollar of your paycheck goes.",
    priceMonthly: 0,
    priceAnnual: 0,
    cta: "Start free",
    stripe: {},
    highlights: ["Safe to Spend & Paycheck Shield", "Bills, paychecks & payday calendar", "Up to 3 debts"],
    bestFor: "you want to know what you can safely spend before payday.",
  },
  {
    id: "starter",
    name: "Momentum",
    tagline: "Start the momentum \u2014 charts that show your debt shrinking.",
    priceMonthly: 3.99,
    priceAnnual: 39.99, // ~10 months -- two months free
    cta: "Build Momentum",
    highlights: ["Everything in Free", "Charts of your debt shrinking", "Up to 10 debts"],
    bestFor: "you have more than 3 debts and want to watch them shrink.",
    stripe: {
      monthly: process.env.NEXT_PUBLIC_STRIPE_STARTER_MONTHLY,
      annual: process.env.NEXT_PUBLIC_STRIPE_STARTER_YEARLY,
    },
    iap: { monthly: "momentum_monthly", annual: "momentum_annual" },
  },
  {
    id: "premium",
    name: "Accelerate",
    tagline: "AI in your corner and the full toolkit, so you pay off faster.",
    priceMonthly: 6.99,
    priceAnnual: 69.99, // ~10 months -- two months free
    highlight: true,
    cta: "Hit Accelerate",
    highlights: [
      "Everything in Momentum",
      "AI Money Assistant that answers from your numbers",
      "Snowball & Avalanche payoff plans",
      "Unlimited debts & statement import",
    ],
    bestFor: "you want a payoff plan and answers about your own numbers.",
    stripe: {
      monthly: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_MONTHLY,
      annual: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_YEARLY,
    },
    iap: { monthly: "accelerate_monthly", annual: "accelerate_annual" },
  },
  {
    id: "connected",
    name: "Autopilot",
    // Jan 2 2027 (audit Phase 4, R7): was "your whole plan runs itself",
    // which overstated it -- bank sync fills balances and debts, and
    // transactions still come from statement uploads.
    tagline: "Connect your accounts to keep balances and debts current, and get each paycheck's plan drafted before payday.",
    priceMonthly: 12.99,
    priceAnnual: 129.99, // ~2 months free vs paying monthly (10 x 12.99 = 129.90)
    cta: "Get Autopilot",
    highlights: [
      "Everything in Accelerate",
      "Bank sync fills in balances, debts & APRs",
      "Plan Autopilot drafts each paycheck's plan before payday",
    ],
    bestFor: "you would rather connect accounts than type in balances.",
    stripe: {
      monthly: process.env.NEXT_PUBLIC_STRIPE_CONNECTED_MONTHLY,
      annual: process.env.NEXT_PUBLIC_STRIPE_CONNECTED_YEARLY,
    },
    iap: { monthly: "autopilot_monthly", annual: "autopilot_annual" },
  },
];

// Tiers shown on the public pricing page. Autopilot stays hidden until
// AUTOPILOT_LIVE is true, but it remains in TIERS so checkout and the webhook
// can resolve its price IDs the moment it launches.
export const VISIBLE_TIERS: Tier[] = AUTOPILOT_LIVE
  ? TIERS
  : TIERS.filter((t) => t.id !== "connected");

// A cell is either a capability (boolean -> green check / rose cross)
// or a value (string -> shown as text, e.g. a quantity limit).
export type FeatureCell = boolean | string;

export type FeatureRow = {
  label: string;
  free: FeatureCell;
  starter: FeatureCell;
  premium: FeatureCell;
  connected: FeatureCell;
};

export type FeatureGroup = { group: string; rows: FeatureRow[] };

// Nov 30 2026: the comparison table is built from the feature guide
// (lib/featureGuide.ts, also what the Features page shows), so the two pages
// list the same features, under the same headings, with the same plan
// access. Vince: "follow the feature guide". Each feature is included in
// its own plan and every plan above it; debt tracking shows its limits.
const PLAN_RANK: Record<GuidePlan, number> = { Free: 0, Momentum: 1, Accelerate: 2, Autopilot: 3 };

function guideRow(f: GuideFeature): FeatureRow {
  if (f.limits) return { label: f.name, ...f.limits };
  const r = PLAN_RANK[f.plan];
  return { label: f.name, free: r <= 0, starter: r <= 1, premium: r <= 2, connected: r <= 3 };
}

export const FEATURE_GROUPS: FeatureGroup[] = [
  ...FEATURE_GUIDE.map((section) => ({ group: section.title, rows: section.features.map(guideRow) })),
  // Support is a service, not a feature, so it is not in the guide.
  {
    group: "Support",
    rows: [
      { label: "Email support", free: true, starter: true, premium: true, connected: true },
      { label: "Priority support", free: false, starter: false, premium: true, connected: true },
    ],
  },
];

// Effective monthly cost when billed annually (for "$X/mo billed yearly").
export function effectiveMonthly(annual: number): number {
  return Math.round((annual / 12) * 100) / 100;
}

// RevenueCat entitlement identifiers, one per paid tier. Configure these to
// match exactly what you create in RevenueCat -> Entitlements. Used by both
// the client purchase flow (lib/iap.ts) and the RevenueCat webhook
// (app/api/revenuecat/webhook/route.ts) -- kept here (not in lib/iap.ts,
// which is "use client" and dynamic-imports the Capacitor SDK) so the
// server-side webhook route never pulls in client/native-only code.
export const TIER_ENTITLEMENTS: Record<Exclude<TierId, "free">, string> = {
  starter: "momentum",
  premium: "accelerate",
  connected: "autopilot",
};

// Highest tier wins if a customer somehow holds more than one active
// entitlement at once (e.g. mid-upgrade, or a support-granted override).
const TIER_PRIORITY: TierId[] = ["connected", "premium", "starter", "free"];

// Given the set of currently-active RevenueCat entitlement identifiers for a
// customer, resolve the highest tier they're entitled to. Returns "free"
// when none of our known entitlements are active (not null -- an unknown/
// foreign entitlement id, if RevenueCat ever sends one we don't recognize,
// is treated the same as "no entitlement" rather than erroring).
export function tierFromEntitlementIds(activeEntitlementIds: string[]): TierId {
  const active = new Set(activeEntitlementIds);
  for (const tier of TIER_PRIORITY) {
    if (tier === "free") continue;
    const entitlementId = TIER_ENTITLEMENTS[tier as Exclude<TierId, "free">];
    if (active.has(entitlementId)) return tier;
  }
  return "free";
}

// Reverse lookup: a Stripe price ID -> the plan tier it belongs to.
// Server- and client-safe: it reads the same NEXT_PUBLIC_ price IDs that
// drive the pricing page, so checkout and the webhook can never disagree
// with what the customer actually saw and paid for. Returns null for
// unknown/foreign price IDs (e.g. stale IDs from an old Stripe account).
export function planForPriceId(
  priceId: string | null | undefined
): TierId | null {
  if (!priceId) return null;
  for (const tier of TIERS) {
    if (priceId === tier.stripe.monthly || priceId === tier.stripe.annual) {
      return tier.id;
    }
  }
  return null;
}
