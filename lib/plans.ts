// lib/plans.ts
// Single source of truth for branding, pricing tiers, Stripe price IDs,
// and the feature comparison matrix. Import this anywhere you show plans
// so pricing, checkout, and gating never drift apart.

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
  },
  {
    id: "starter",
    name: "Momentum",
    tagline: "Start the momentum -- charts that show your debt shrinking.",
    priceMonthly: 3.99,
    priceAnnual: 39.99, // ~10 months -- two months free
    cta: "Build Momentum",
    highlights: ["Everything in Free", "Charts of your debt shrinking", "Up to 10 debts"],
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
    stripe: {
      monthly: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_MONTHLY,
      annual: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_YEARLY,
    },
    iap: { monthly: "accelerate_monthly", annual: "accelerate_annual" },
  },
  {
    id: "connected",
    name: "Autopilot",
    tagline: "Connect your accounts and your whole plan runs itself.",
    priceMonthly: 12.99,
    priceAnnual: 129.99, // ~2 months free vs paying monthly (10 x 12.99 = 129.90)
    cta: "Get Autopilot",
    highlights: [
      "Everything in Accelerate",
      "Bank sync fills in balances, debts & APRs",
      "Plan Autopilot drafts each paycheck's plan before payday",
    ],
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

export const FEATURE_GROUPS: FeatureGroup[] = [
  // Nov 30 2026: the core paycheck tools are free on every plan (none of
  // these pages is plan-gated), but the table never listed them -- the only
  // Safe to Spend row sat under Autopilot, which read as if Safe to Spend
  // itself were an Autopilot feature.
  {
    group: "Paycheck planning",
    rows: [
      { label: "Safe to Spend", free: true, starter: true, premium: true, connected: true },
      { label: "Paycheck Shield (which paycheck could come up short)", free: true, starter: true, premium: true, connected: true },
      { label: "Survival Mode & Plan Drift", free: true, starter: true, premium: true, connected: true },
      { label: "Savings goals & Money Score", free: true, starter: true, premium: true, connected: true },
    ],
  },
  {
    group: "Tracking",
    rows: [
      { label: "Debts tracked", free: "Up to 3", starter: "Up to 10", premium: "Unlimited", connected: "Unlimited" },
      { label: "Bills & paychecks", free: true, starter: true, premium: true, connected: true },
      { label: "Net worth & assets", free: true, starter: true, premium: true, connected: true },
      { label: "Calendar & 30-day upcoming view", free: true, starter: true, premium: true, connected: true },
    ],
  },
  {
    group: "Insights",
    rows: [
      { label: "Charts & visualizations", free: false, starter: true, premium: true, connected: true },
      { label: "Snowball & Avalanche payoff", free: false, starter: false, premium: true, connected: true },
      { label: "Advanced analytics", free: false, starter: false, premium: true, connected: true },
      // Not tier-gated -- every signed-in user gets all 6 courses, with each
      // course unlocking once the one before it is fully complete. Listed
      // here (true across every column) to show it's not a paywalled perk.
      { label: "Paycheck Planner University (6 courses)", free: true, starter: true, premium: true, connected: true },
    ],
  },
  {
    group: "Smart tools",
    rows: [
      // Nov 30 2026: the AI chat now answers from the user's own numbers
      // (lib/financialContext.ts), so the row says what it actually does.
      { label: "AI Money Assistant (answers from your numbers)", free: false, starter: false, premium: true, connected: true },
      { label: "Camera bill & paycheck capture", free: false, starter: false, premium: true, connected: true },
      // Was starter-and-up when this lived on a separate Report page; now it's
      // a "Download PDF summary" action on the Payoff Plan page, which is
      // itself Accelerate-and-up (see "Snowball & Avalanche payoff" above).
      { label: "PDF reports & export", free: false, starter: false, premium: true, connected: true },
    ],
  },
  {
    group: "Automation",
    rows: [
      // Renamed from "Bank account sync (Plaid)" (Aug 15) -- don't expose the
      // vendor name in pricing copy; keeps this row accurate no matter which
      // aggregator/product powers it under the hood. Renamed again Aug 27:
      // this is a credit-card (Plaid Liabilities) connection, not a bank/
      // checking-savings one -- the separate "Checking & savings balance
      // sync" row was removed the same day since the app can't do that.
      { label: "Automatic credit card sync", free: false, starter: false, premium: false, connected: true },
      { label: "Auto-import debts, balances & APRs", free: false, starter: false, premium: false, connected: true },
      { label: "Income, bills & balances filled in from your bank", free: false, starter: false, premium: false, connected: true },
      { label: "Plan Autopilot: each paycheck's plan drafted 3 days before payday", free: false, starter: false, premium: false, connected: true },
      { label: "Recurring-charge detector", free: false, starter: false, premium: false, connected: true },
      // Bank statement import (Phase 1 CSV, Aug 15; PDF added same day):
      // works today with zero Plaid dependency, so it's available a tier
      // earlier than the Plaid-powered rows above.
      { label: "Import a bank statement (PDF or CSV)", free: false, starter: false, premium: true, connected: true },
    ],
  },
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
