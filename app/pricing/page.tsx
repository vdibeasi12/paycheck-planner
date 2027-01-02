"use client";

import { isNativeApp, isIOSApp, useIsIOSApp } from "@/lib/platform";
import {
  loadIAPPackages,
  purchaseIAPPackage,
  restoreIAPPurchases,
  type IAPPackage,
} from "@/lib/iap";
import { supabase } from "@/lib/supabase/client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, X, Sparkles } from "lucide-react";
import {
  BRAND,
  VISIBLE_TIERS,
  FEATURE_GROUPS,
  type Tier,
  type TierId,
  type FeatureCell,
} from "@/lib/plans";
import { PaycheckPlannerLogo } from "@/components/PaycheckPlannerLogo";

type Billing = "monthly" | "annual";

export default function PricingPage() {
  const [billing, setBilling] = useState<Billing>("annual");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mobileTierId, setMobileTierId] = useState<TierId>(
    VISIBLE_TIERS.find((t) => t.highlight)?.id ?? VISIBLE_TIERS[0].id
  );

  // iOS only (App Store Guideline 3.1.2): show the App Store's own localized
  // price for each plan instead of our hardcoded USD figures, so the price on
  // the card always matches the StoreKit purchase sheet in every storefront.
  // Keyed by RevenueCat package identifier AND StoreKit product id, the same
  // two keys handleIOSPurchase() matches on. Empty on web/Android.
  const ios = useIsIOSApp();
  const [storePrices, setStorePrices] = useState<Record<string, string>>({});
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);
  // iOS only: whether the App Store subscriptions have loaded. "error" shows
  // a visible notice with a Try again button instead of a paywall that has
  // nothing to sell (App Review 2.1(b), Oct 2026).
  const [storeStatus, setStoreStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [storeReloadKey, setStoreReloadKey] = useState(0);
  // Short technical reason shown in small print under the notice, so a
  // screenshot (App Review attaches one) tells us what actually failed.
  const [storeErrorCode, setStoreErrorCode] = useState<string | null>(null);

  useEffect(() => {
    if (ios !== true) return;
    let cancelled = false;
    setStoreStatus("loading");
    loadIAPPackages().then(({ packages, error: loadError }) => {
      if (cancelled) return;
      const map: Record<string, string> = {};
      for (const p of packages) {
        map[p.identifier] = p.product.priceString;
        map[p.product.identifier] = p.product.priceString;
      }
      setStorePrices(map);
      setStoreErrorCode(loadError ? loadError.slice(0, 120) : null);
      setStoreStatus(loadError ? "error" : "ready");
    });
    return () => {
      cancelled = true;
    };
  }, [ios, storeReloadKey]);

  function storePriceFor(tier: Tier): string | null {
    if (ios !== true) return null;
    const id = billing === "annual" ? tier.iap?.annual : tier.iap?.monthly;
    if (!id) return null;
    return storePrices[id] ?? null;
  }

  // Guideline 3.1.1 requires a way to restore previously purchased App Store
  // subscriptions. Restores through StoreKit, then runs the same server
  // reconciliation as a fresh purchase so profiles.plan updates immediately.
  async function handleRestore() {
    setError(null);
    setRestoreMessage(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      window.location.href = "/login?redirectTo=/pricing";
      return;
    }
    try {
      setRestoring(true);
      const result = await restoreIAPPurchases();
      if (!result.ok) {
        setError(
          `We couldn't restore purchases. Please try again -- if it keeps happening, email ${BRAND.supportEmail}.`
        );
        return;
      }
      await fetch("/api/revenuecat/confirm", { method: "POST" }).catch(() => {
        /* webhook still reconciles even if the fast path fails */
      });
      if (result.tier === "free") {
        setRestoreMessage("No active App Store subscription was found for this Apple ID.");
        return;
      }
      window.location.href = "/dashboard";
    } catch (err) {
      console.error("IAP restore error:", err);
      setError("We couldn't reach the App Store. Check your connection and try again.");
    } finally {
      setRestoring(false);
    }
  }

  async function handleIOSPurchase(tier: Tier) {
    setError(null);

    // Purchasing has to attribute to a signed-in account -- RevenueCat's
    // appUserID is set to the Supabase user id at login (see NativeInit.tsx
    // / lib/iap.ts). A logged-out visitor goes create an account first, same
    // as the free tier does above.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      window.location.href = "/signup?next=/pricing";
      return;
    }

    const packageId =
      billing === "annual" ? tier.iap?.annual : tier.iap?.monthly;
    if (!packageId) {
      setError(
        `This plan isn't available right now. Please try again later or email ${BRAND.supportEmail}.`
      );
      return;
    }

    try {
      setLoadingId(tier.id);
      const { packages, error: loadError } = await loadIAPPackages();
      const pkg = packages.find(
        (p) => p.identifier === packageId || p.product.identifier === packageId
      );
      if (!pkg) {
        console.error(
          loadError
            ? `Could not load App Store subscriptions: ${loadError}`
            : `No RevenueCat package found for identifier "${packageId}". Check the offering configuration in RevenueCat matches lib/plans.ts.`
        );
        setError(
          `We couldn't load App Store subscriptions. Check your connection and tap the plan again. If it keeps happening, email ${BRAND.supportEmail}.`
        );
        setStoreStatus("error");
        return;
      }
      if (storeStatus !== "ready") {
        // The mount-time load failed but this one worked -- show real prices.
        const map: Record<string, string> = {};
        for (const p of packages) {
          map[p.identifier] = p.product.priceString;
          map[p.product.identifier] = p.product.priceString;
        }
        setStorePrices(map);
        setStoreStatus("ready");
      }

      const result = await purchaseIAPPackage(pkg);
      if (!result.ok) {
        if (!result.cancelled) {
          console.error("IAP purchase failed:", result.error);
          setError(
            `We couldn't complete the purchase. Please try again — if it keeps happening, email ${BRAND.supportEmail}.`
          );
        }
        return;
      }

      // Fast-path server reconciliation (the webhook will also confirm this
      // independently, see app/api/revenuecat/webhook/route.ts) so the rest
      // of the app reflects the new plan immediately.
      await fetch("/api/revenuecat/confirm", { method: "POST" }).catch(() => {
        /* webhook still catches this even if the fast path fails */
      });

      window.location.href = "/dashboard";
    } catch (err) {
      console.error("IAP purchase error:", err);
      setError("We couldn't reach the App Store. Check your connection and try again.");
    } finally {
      setLoadingId(null);
    }
  }

  async function handleCheckout(tier: Tier) {
    setError(null);

    // Free tier just sends people into the product.
    if (tier.id === "free") {
      window.location.href = "/signup";
      return;
    }

    // App Store Guideline 3.1.1 requires paid content unlocked in-app to go
    // through Apple's In-App Purchase system -- iOS gets a real StoreKit
    // purchase via RevenueCat (see lib/iap.ts), not a Stripe checkout link.
    // Google Play has no equivalent blanket rule, so Android keeps using
    // Stripe, same as the web.
    if (isIOSApp()) {
      await handleIOSPurchase(tier);
      return;
    }

    const priceId = billing === "annual" ? tier.stripe.annual : tier.stripe.monthly;

    // No price wired up for this tier/billing combo. That's a config problem
    // (missing/empty NEXT_PUBLIC_STRIPE_* env var), so surface it instead of
    // silently bouncing to signup like before.
    if (!priceId) {
      console.error(
        `No Stripe price configured for ${tier.id} (${billing}). Check NEXT_PUBLIC_STRIPE_* env vars.`
      );
      setError(
        `This plan isn't available right now. Please try again later or email ${BRAND.supportEmail}.`
      );
      return;
    }

    try {
      setLoadingId(tier.id);

      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });

      const data = await res.json().catch(() => null);

      // Happy path: Stripe handed us a hosted checkout URL.
      if (res.ok && data?.url) {
        if (isNativeApp()) {
          // Android only reaches here (iOS already bailed above). Open in
          // an in-app browser overlay instead of window.location.href --
          // that would navigate the app's own Capacitor webview away to
          // checkout.stripe.com, which breaks the native bridge. Same
          // pattern already used for Google sign-in (see NativeInit.tsx).
          const { Browser } = await import("@capacitor/browser");
          await Browser.open({ url: data.url });
        } else {
          window.location.href = data.url;
        }
        return;
      }

      // Not signed in yet — expected from the public pricing page. Send them
      // to sign up; they can come back and subscribe afterward.
      if (res.status === 401) {
        window.location.href = "/signup";
        return;
      }

      // Anything else is a genuine failure: an inactive/foreign price ID, a
      // Stripe-account mismatch, an outage, etc. Show it instead of hiding it.
      console.error("Checkout failed:", res.status, data);
      setError(
        `We couldn't start checkout. Please try again — if it keeps happening, email ${BRAND.supportEmail}.`
      );
    } catch (err) {
      console.error("Checkout request error:", err);
      setError("We couldn't reach checkout. Check your connection and try again.");
    } finally {
      setLoadingId(null);
    }
  }

  // iOS app users now see the SAME full pricing table as web/Android below --
  // tier cards, feature comparison, FAQ, the works. The only thing that
  // differs per platform is what happens on tap (handleCheckout above):
  // iOS purchases through RevenueCat/StoreKit, web and Android through
  // Stripe. There is deliberately no more iOS-only "manage on the web"
  // bail-out screen -- that pattern hid a real purchase mechanism from App
  // Review while still unlocking paid features for anyone who'd bought on
  // the web, which is exactly what Guideline 3.1.1 exists to prevent.

  return (
    <main
      className="pricing-canvas min-h-screen text-slate-100"
      style={{
        background:
          "radial-gradient(1200px 600px at 50% -10%, #16243f 0%, #0a1228 55%, #070d1c 100%)",
      }}
    >

      <div className="mx-auto max-w-6xl px-6 pb-24">
        {/* Hero */}
        <section className="pt-10 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">
            Pricing
          </p>
          <h1 className="mx-auto max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Pick the plan that pays you back
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-slate-400">
            Start free. Upgrade when you want charts, payoff strategies, and AI in
            your corner. Cancel anytime.
          </p>

          {/* Billing toggle */}
          <div className="mt-8 inline-flex items-center gap-3">
            <BillingToggle billing={billing} onChange={setBilling} />
          </div>
          <p className="mt-3 h-5 text-sm text-emerald-400">
            {billing === "annual" ? "You're saving two months on every paid plan." : "\u00A0"}
          </p>
        </section>

        {/* Checkout error (only shown when something actually fails) */}
        {error && (
          <div
            role="alert"
            className="mx-auto mt-8 max-w-xl rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-center text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        {/* iOS: App Store subscriptions loading / failed to load. */}
        {ios === true && storeStatus === "loading" && (
          <p role="status" className="mx-auto mt-8 max-w-xl text-center text-sm text-slate-400">
            Loading App Store prices...
          </p>
        )}
        {ios === true && storeStatus === "error" && (
          <div
            role="alert"
            className="mx-auto mt-8 max-w-xl rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-center text-sm text-amber-100"
          >
            {"We couldn't load App Store subscriptions. Check your connection and try again."}
            {storeErrorCode && (
              <p className="mt-2 break-words text-xs text-amber-200/70">
                {"Code: " + storeErrorCode}
              </p>
            )}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStoreReloadKey((k) => k + 1);
                }}
                className="rounded-lg border border-amber-400/60 px-4 py-2 text-sm font-semibold text-amber-100 hover:bg-amber-500/20"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Tier cards. The sr-only H2 keeps the outline H1 > H2 > H3 --
            without it the plan names (H3) sat directly under the H1. */}
        <h2 className="sr-only">Choose a plan</h2>
        <section className={`mt-10 grid gap-6 ${VISIBLE_TIERS.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
          {VISIBLE_TIERS.map((tier) => (
            <TierCard
              key={tier.id}
              tier={tier}
              billing={billing}
              loading={loadingId === tier.id}
              onSelect={() => handleCheckout(tier)}
              storePrice={storePriceFor(tier)}
            />
          ))}
        </section>

        {/* Jan 1 2027: the trust questions people ask right at the price --
            can it touch my money, can I leave -- answered next to the
            cards, with a link to the plain-language security page. */}
        <section
          aria-label="Before you choose"
          className="mx-auto mt-8 grid max-w-4xl gap-3 text-sm text-slate-300 sm:grid-cols-3"
        >
          <p className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
            <span className="font-semibold text-white">Read-only bank connections.</span> Autopilot can see balances
            and debt details. It can never move money.
          </p>
          <p className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
            <span className="font-semibold text-white">Cancel anytime.</span> Your plan keeps its paid features until
            the end of the period you paid for.
          </p>
          <p className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
            <span className="font-semibold text-white">Your data stays yours.</span> Never sold, and you can delete
            it yourself at any time.{" "}
            <Link href="/security" className="text-emerald-300 hover:text-emerald-200">
              How we protect it
            </Link>
          </p>
        </section>

        {/* Subscription terms (App Store Guideline 3.1.2). The auto-renew
            disclosure and Restore Purchases are iOS-only; the Terms of Use
            and Privacy Policy links show on every platform. */}
        <section className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-slate-400">
          {ios === true && (
            <>
              <p>
                Paid plans are auto-renewing subscriptions (monthly or yearly, as
                shown above). Payment is charged to your Apple ID at confirmation
                of purchase. Your subscription renews automatically at the same
                price unless it is cancelled at least 24 hours before the end of
                the current period. Manage or cancel anytime in your Apple ID
                account settings.
              </p>
              <button
                type="button"
                onClick={handleRestore}
                disabled={restoring}
                className="mt-4 rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-emerald-400 hover:text-emerald-300 disabled:opacity-60"
              >
                {restoring ? "Restoring..." : "Restore Purchases"}
              </button>
              {restoreMessage && (
                <p role="status" className="mt-3 text-sm text-slate-300">
                  {restoreMessage}
                </p>
              )}
            </>
          )}
          <p className="mt-4">
            <Link href="/terms" className="underline underline-offset-4 hover:text-emerald-400">
              Terms of Use
            </Link>
            {" | "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-emerald-400">
              Privacy Policy
            </Link>
            {ios === true && (
              <>
                {" | "}
                <a
                  href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-emerald-400"
                >
                  Apple Standard EULA
                </a>
              </>
            )}
          </p>
        </section>

        {/* Comparison matrix */}
        <section className="mt-20">
          <h2 className="text-center text-2xl font-bold tracking-tight">
            Compare every feature
          </h2>
          <p className="mt-2 text-center text-base text-slate-300">
            Everything in each plan, side by side.
          </p>

          {/* Desktop / tablet: full side-by-side table (plenty of width, no scrolling needed) */}
          <div className="mt-8 hidden overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/40 md:block">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <caption className="sr-only">Features included in each Paycheck Planner plan</caption>
              <thead>
                <tr className="border-b border-slate-800">
                  <th scope="col" className="bg-[#0f172a] px-5 py-4 text-base font-semibold text-white">
                    Feature
                  </th>
                  {VISIBLE_TIERS.map((t) => (
                    <th
                      key={t.id}
                      scope="col"
                      className="px-5 py-4 text-center text-base font-semibold"
                    >
                      <span className={t.highlight ? "text-emerald-400" : "text-white"}>
                        {t.name}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              {/* Each feature group is its own tbody (rendered by GroupRows) so
                  the group label can be a real rowgroup header. */}
              {FEATURE_GROUPS.map((group) => (
                <GroupRows key={group.group} group={group.group} rows={group.rows} />
              ))}
            </table>
          </div>

          {/* Mobile: pick one plan at a time, no horizontal scrolling at all */}
          <div className="mt-8 md:hidden">
            {/* Sep 12 2026, Vince, with a photo of a Galaxy: "Autopilot" was
                sliced in half by the right edge. This was a horizontal
                scroller (flex + overflow-x-auto + shrink-0 pills) with no
                scroll affordance at all -- no fade, no arrow, no partial
                second row -- so a clipped tab read as broken rather than as
                "swipe me." Four pills need about 404px and the page column is
                312px on a 360px screen.

                A scroller was the wrong shape for this anyway. The whole
                point of the section is COMPARING plans, and the tab that was
                falling off the edge is the most expensive one. Hiding the
                top tier behind an invisible swipe is a hidden upsell.

                Two rows of two on a phone, one row of four from sm up. Every
                plan visible at once, nothing to discover, no scrolling --
                which is also what the comment on this block already promised
                ("no horizontal scrolling at all") and the tab strip itself
                was quietly breaking. */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {VISIBLE_TIERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMobileTierId(t.id)}
                  aria-pressed={mobileTierId === t.id}
                  className={`w-full rounded-full px-3 py-2.5 text-sm font-semibold transition ${
                    mobileTierId === t.id
                      ? "bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950"
                      : "border border-slate-700 text-slate-300"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/40">
              {FEATURE_GROUPS.map((group) => (
                <div key={group.group}>
                  <div className="bg-[#0f172a] px-5 pt-4 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    {group.group}
                  </div>
                  {group.rows.map((row, i) => {
                    const value = row[mobileTierId];
                    return (
                      <div
                        key={row.label}
                        className={`flex items-center justify-between gap-3 px-5 py-3 ${
                          i % 2 ? "bg-slate-900/20" : ""
                        }`}
                      >
                        <span className="text-base text-white">{row.label}</span>
                        {typeof value === "string" ? (
                          <span className="shrink-0 text-right text-base font-medium text-white">
                            {value}
                          </span>
                        ) : value ? (
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                            <Check size={15} strokeWidth={3} aria-label="Included" />
                          </span>
                        ) : (
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-400">
                            <X size={15} strokeWidth={3} aria-label="Not included" />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto mt-20 max-w-2xl">
          {/* Structured data mirrors the visible FAQ content exactly below --
              Google requires that match for FAQPage rich results to be
              eligible, so if you edit the questions/answers below, update
              this block too. */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: [
                  {
                    "@type": "Question",
                    name: "Can I switch plans later?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Yes — upgrade or downgrade anytime. Changes take effect immediately and we prorate the difference.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "What does the annual plan save me?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Annual billing is twelve months for the price of ten — two months free on every paid plan.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Do I need a card for the Free plan?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "No. The Free plan stays free, no card required.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "How do I get help?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: `Email us anytime at ${BRAND.supportEmail}. Accelerate and Autopilot members get priority replies.`,
                    },
                  },
                ],
              }),
            }}
          />
          <h2 className="text-center text-2xl font-bold tracking-tight">Common questions</h2>
          <div className="mt-8 space-y-5">
            <Faq q="Can I switch plans later?">
              Yes — upgrade or downgrade anytime. Changes take effect immediately and
              we prorate the difference.
            </Faq>
            <Faq q="What does the annual plan save me?">
              Annual billing is twelve months for the price of ten — two months free
              on every paid plan.
            </Faq>
            <Faq q="Do I need a card for the Free plan?">
              No. The Free plan stays free, no card required.
            </Faq>
            <Faq q="How do I get help?">
              Email us anytime at {BRAND.supportEmail}. Accelerate and Autopilot members get priority
              replies.
            </Faq>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
          <PaycheckPlannerLogo size={32} />
          <p className="text-base text-slate-300">
            A product of {BRAND.company} ·{" "}
            <a href={`mailto:${BRAND.supportEmail}`}
              className="text-slate-300 underline-offset-4 hover:text-emerald-400 hover:underline"
            >
              {BRAND.supportEmail}
            </a>
          </p>
          <p className="text-sm text-slate-400">
            © {new Date().getFullYear()} {BRAND.company}
          </p>
        </div>
      </footer>
    </main>
  );
}

/* ---------------- components ---------------- */

function BillingToggle({
  billing,
  onChange,
}: {
  billing: Billing;
  onChange: (b: Billing) => void;
}) {
  return (
    <div className="relative inline-flex rounded-full border border-slate-700 bg-slate-900/70 p-1">
      <span
        className="absolute inset-y-1 w-1/2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-transform duration-300"
        style={{ transform: billing === "annual" ? "translateX(100%)" : "translateX(0)" }}
        aria-hidden="true"
      />
      {(["monthly", "annual"] as Billing[]).map((b) => (
        <button
          key={b}
          type="button"
          onClick={() => onChange(b)}
          className={`relative z-10 w-28 rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition-colors ${
            billing === b ? "text-slate-950" : "text-slate-300 hover:text-white"
          }`}
        >
          {b === "annual" ? "Annual" : "Monthly"}
        </button>
      ))}
    </div>
  );
}

function TierCard({
  tier,
  billing,
  loading,
  onSelect,
  storePrice = null,
}: {
  tier: Tier;
  billing: Billing;
  loading: boolean;
  onSelect: () => void;
  // iOS only: the App Store's localized price string (e.g. "$3.99"). When
  // present it replaces our hardcoded USD headline so the card matches the
  // StoreKit purchase sheet exactly.
  storePrice?: string | null;
}) {
  const isFree = tier.id === "free";
  const annual = billing === "annual";
  const headlinePrice = isFree
    ? 0
    : annual
    ? tier.priceAnnual
    : tier.priceMonthly;

  return (
    <div
      className={`relative flex flex-col rounded-2xl border p-6 ${
        tier.highlight
          ? "border-emerald-400/60 bg-emerald-400/[0.06] shadow-[0_0_40px_-12px_rgba(52,211,153,0.5)]"
          : "border-slate-800 bg-slate-900/50"
      }`}
    >
      {tier.highlight && (
        <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-3 py-1 text-xs font-bold text-slate-950">
          <Sparkles size={12} /> Most popular
        </span>
      )}

      <h3 className="text-lg font-semibold">{tier.name}</h3>
      <p className="mt-1 min-h-[40px] text-sm text-slate-400">{tier.tagline}</p>
      {tier.bestFor && (
        <p className="mt-2 min-h-[40px] text-xs text-slate-300">
          <span className="font-semibold text-emerald-300">Best if</span> {tier.bestFor}
        </p>
      )}

      <div className="mt-5">
        <div className="flex items-end gap-1">
          <span className="text-4xl font-bold tracking-tight tabular-nums">
            {!isFree && storePrice
              ? storePrice
              : `$${isFree ? "0" : headlinePrice.toFixed(2).replace(/\.00$/, "")}`}
          </span>
          {!isFree && (
            <span className="pb-1 text-sm text-slate-400">{annual ? "/yr" : "/mo"}</span>
          )}
        </div>
        <p className="mt-1 min-h-[20px] text-xs text-slate-500">
          {isFree
            ? "Free forever"
            : annual
            ? storePrice
              ? `${storePrice} billed yearly, auto-renews`
              : `About $${(Math.floor((tier.priceAnnual / 12) * 100) / 100).toFixed(2)}/mo \u00B7 billed yearly \u00B7 2 months free`
            : storePrice
            ? "Billed monthly, auto-renews"
            : "Billed monthly"}
        </p>
      </div>

      <button
        type="button"
        onClick={onSelect}
        disabled={loading}
        className="mt-6 w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
      >
        {loading ? "Redirecting…" : tier.cta}
      </button>

      {tier.highlights && tier.highlights.length > 0 && (
        <ul className="mt-5 space-y-2 text-sm text-slate-300">
          {tier.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2">
              <Check size={16} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GroupRows({ group, rows }: { group: string; rows: typeof FEATURE_GROUPS[number]["rows"] }) {
  return (
    <tbody>
      <tr>
        <th
          scope="rowgroup"
          colSpan={VISIBLE_TIERS.length + 1}
          className="bg-[#0f172a] px-5 pt-5 pb-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {group}
        </th>
      </tr>
      {rows.map((row, i) => (
        <tr key={row.label} className={i % 2 ? "bg-slate-900/20" : ""}>
          <th scope="row" className="bg-[#0f172a] px-5 py-3 text-left text-base font-normal text-white">
            {row.label}
          </th>
          {VISIBLE_TIERS.map((col) => (
            <Cell key={col.id} value={row[col.id]} highlight={col.highlight} />
          ))}
        </tr>
      ))}
    </tbody>
  );
}

function Cell({ value, highlight = false }: { value: FeatureCell; highlight?: boolean }) {
  return (
    <td className={`px-5 py-3 text-center ${highlight ? "bg-emerald-400/[0.04]" : ""}`}>
      {typeof value === "string" ? (
        <span className="text-base font-medium text-white">{value}</span>
      ) : value ? (
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
          <Check size={15} strokeWidth={3} aria-label="Included" />
        </span>
      ) : (
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/10 text-rose-400">
          <X size={15} strokeWidth={3} aria-label="Not included" />
        </span>
      )}
    </td>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <h3 className="text-base font-semibold text-white">{q}</h3>
      <p className="mt-2 text-base leading-relaxed text-slate-300">{children}</p>
    </div>
  );
}
