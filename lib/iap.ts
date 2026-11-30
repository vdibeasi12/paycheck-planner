// lib/iap.ts
// Thin wrapper around the RevenueCat Capacitor SDK (@revenuecat/purchases-capacitor),
// which bridges to native StoreKit on iOS. This is the ONLY purchase path that
// should ever run inside the iOS app -- App Store Guideline 3.1.1 requires paid
// digital content unlocked in-app to go through Apple's In-App Purchase system.
//
// Web and Android keep using Stripe Checkout (see app/api/stripe/checkout and
// lib/plans.ts) -- that's unchanged. This file only activates on iOS native.
//
// All calls are dynamic-imported and guarded by isIOSApp() so this never enters
// the web bundle or runs during SSR, matching the existing pattern in
// NativeInit.tsx and lib/platform.ts.
//
// Oct 15 2026 (App Review rejection, Guideline 2.1(b) "the subscription failed
// to load"): every SDK call now goes through ensureConfigured() first.
// Previously only NativeInit.tsx configured the SDK, asynchronously, while the
// pricing page and PaywallOverlay called getOfferings() on mount without
// waiting for it. The iOS shell loads this web app from a remote URL, so every
// full page load re-runs this module with `configured = false` -- on a cold
// load of /pricing the offerings request could beat configure() and fail,
// leaving the paywall with nothing to sell. A failed configure() also used to
// leave a rejected promise cached forever, so IAP stayed dead for the rest of
// that page. Offerings loading now also retries with backoff and reports the
// failure instead of silently returning an empty list.
"use client";

import { isIOSApp } from "@/lib/platform";
import { TIERS, tierFromEntitlementIds, type TierId } from "@/lib/plans";

// Public (client-safe) RevenueCat API key for the iOS app. Get this from
// RevenueCat -> Project -> Apps -> (your iOS app) -> API Keys. It is safe to
// expose in the client bundle (same trust level as a Stripe publishable key).
const REVENUECAT_IOS_API_KEY = process.env.NEXT_PUBLIC_REVENUECAT_IOS_API_KEY;

// Offerings load attempts and the wait before each retry. StoreKit product
// fetches in the review sandbox can be slow or fail transiently on the first
// call after launch, so give it three tries over ~3.5 seconds before telling
// the user anything went wrong.
const OFFERINGS_RETRY_DELAYS_MS = [0, 1000, 2500];

let configured = false;
let configuringPromise: Promise<void> | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function errorMessage(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as { message?: unknown; code?: unknown; readableErrorCode?: unknown };
    const parts: string[] = [];
    if (typeof e.readableErrorCode === "string") parts.push(e.readableErrorCode);
    else if (e.code !== undefined) parts.push(String(e.code));
    if (typeof e.message === "string") parts.push(e.message);
    if (parts.length) return parts.join(": ");
  }
  return String(err);
}

/**
 * Make sure the native RevenueCat SDK is configured before any call that
 * needs it. Safe to call any number of times, from anywhere, concurrently --
 * all callers share one in-flight configure. If the native SDK was already
 * configured by an earlier page load in this same app session it is reused
 * rather than configured a second time. A failure clears the cached promise
 * so the next call tries again instead of failing forever.
 */
async function ensureConfigured(appUserId?: string): Promise<void> {
  if (configured) return;
  if (!REVENUECAT_IOS_API_KEY) {
    throw new Error(
      "NEXT_PUBLIC_REVENUECAT_IOS_API_KEY is not set -- IAP disabled"
    );
  }
  if (configuringPromise) return configuringPromise;

  configuringPromise = (async () => {
    const { Purchases, LOG_LEVEL } = await import(
      "@revenuecat/purchases-capacitor"
    );
    let alreadyConfigured = false;
    try {
      const status = await Purchases.isConfigured();
      alreadyConfigured = !!status?.isConfigured;
    } catch {
      alreadyConfigured = false;
    }
    if (!alreadyConfigured) {
      if (process.env.NODE_ENV !== "production") {
        await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG });
      }
      await Purchases.configure({
        apiKey: REVENUECAT_IOS_API_KEY,
        appUserID: appUserId,
      });
    }
    configured = true;
  })();

  try {
    await configuringPromise;
  } catch (err) {
    configuringPromise = null;
    throw err;
  }
}

/**
 * Configure the RevenueCat SDK. Safe to call multiple times -- only the
 * first call actually configures the native SDK. No-ops outside the iOS app.
 *
 * appUserId: pass the Supabase auth user id when known so RevenueCat's
 * customer record maps 1:1 to our own user (this is what the RevenueCat
 * webhook keys off of to update `profiles.plan`). Omit to configure
 * anonymously at cold start, then call `loginIAPUser` once auth resolves.
 */
export async function configureIAP(appUserId?: string): Promise<void> {
  if (!isIOSApp()) return;
  try {
    await ensureConfigured(appUserId);
  } catch (err) {
    console.error("configureIAP failed:", errorMessage(err));
  }
}

/**
 * Associate the current RevenueCat customer with our Supabase user id.
 * Call this right after Supabase auth resolves (sign-in, or an already-
 * warm session on app launch) so purchases attribute to the right account.
 * No-ops outside the iOS app.
 */
export async function loginIAPUser(userId: string): Promise<void> {
  if (!isIOSApp()) return;
  await ensureConfigured();
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  await Purchases.logIn({ appUserID: userId });
}

/** Call on sign-out so the next user on this device doesn't inherit entitlements. */
export async function logoutIAPUser(): Promise<void> {
  if (!isIOSApp()) return;
  await ensureConfigured();
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { isAnonymous } = await Purchases.isAnonymous();
  if (isAnonymous) return; // logOut() throws for an anonymous customer
  await Purchases.logOut();
}

export type IAPPackage = {
  identifier: string;
  product: { identifier: string; priceString: string; title: string };
  // The original RevenueCat object, passed back into the purchase call:
  // a PurchasesPackage when kind is "package" (normal path, from the current
  // offering), a PurchasesStoreProduct when kind is "product" (fallback path,
  // fetched straight from StoreKit -- see loadProductsDirect()).
  raw: unknown;
  kind?: "package" | "product";
};

// Every App Store product id the app sells, read from lib/plans.ts so the
// StoreKit fallback can never drift from the ids the paywall looks up.
function allIAPProductIds(): string[] {
  const ids: string[] = [];
  for (const t of TIERS) {
    if (t.iap?.monthly) ids.push(t.iap.monthly);
    if (t.iap?.annual) ids.push(t.iap.annual);
  }
  return ids;
}

/**
 * Nov 29 2026 (second 2.1(b) rejection, Nov 3): fallback that asks StoreKit
 * for the products directly, bypassing RevenueCat's offerings request.
 * getOfferings() needs BOTH RevenueCat's backend and StoreKit to answer;
 * getProducts() only needs StoreKit. If the review network cannot reach
 * RevenueCat, or the offerings call fails for any other reason while StoreKit
 * itself is fine, the paywall still has real, purchasable products.
 * Returns [] on any failure, never throws.
 */
async function loadProductsDirect(): Promise<IAPPackage[]> {
  try {
    await ensureConfigured();
    const { Purchases } = await import("@revenuecat/purchases-capacitor");
    const { products } = await Purchases.getProducts({
      productIdentifiers: allIAPProductIds(),
    });
    return (products || []).map((p: any) => ({
      identifier: p.identifier,
      product: {
        identifier: p.identifier,
        priceString: p.priceString,
        title: p.title,
      },
      raw: p,
      kind: "product" as const,
    }));
  } catch (err) {
    console.error("loadProductsDirect failed:", errorMessage(err));
    return [];
  }
}

/**
 * Collect what we can about WHY the App Store would not sell anything, so a
 * failure in App Review (which we cannot reproduce) leaves real evidence in
 * public.events instead of a generic "failed to load". Never throws.
 */
async function iapDiagnostics(): Promise<string> {
  const parts: string[] = [];
  try {
    const { Purchases } = await import("@revenuecat/purchases-capacitor");
    try {
      const r = await Purchases.canMakePayments();
      parts.push(`canPay=${r?.canMakePayments}`);
    } catch (e) {
      parts.push(`canPay=err(${errorMessage(e).slice(0, 60)})`);
    }
    try {
      const sf = await Purchases.getStorefront();
      parts.push(`storefront=${sf?.countryCode ?? "none"}`);
    } catch (e) {
      parts.push(`storefront=err(${errorMessage(e).slice(0, 60)})`);
    }
  } catch (e) {
    parts.push(`plugin=err(${errorMessage(e).slice(0, 60)})`);
  }
  return parts.join(" ");
}

/** Fire-and-forget report of an IAP load problem to /api/track. */
function reportIAPProblem(stage: string, detail: string): void {
  try {
    const body = JSON.stringify({
      eventName: "iap_load_failed",
      path: typeof location !== "undefined" ? location.pathname : null,
      stage,
      detail: detail.slice(0, 480),
    });
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* reporting must never break the paywall */
  }
}

export type IAPPackagesResult = {
  packages: IAPPackage[];
  // null on success. A short technical description otherwise (for logs and
  // support), never shown to users verbatim.
  error: string | null;
};

/**
 * Fetch the current default offering's packages (the priced options to show
 * on the paywall), retrying with backoff. Never throws. On web/Android it
 * returns an empty list with no error. On iOS an empty list always comes
 * with an error explaining why, so the UI can show a retry instead of a
 * paywall with nothing on it.
 */
export async function loadIAPPackages(): Promise<IAPPackagesResult> {
  if (!isIOSApp()) return { packages: [], error: null };

  let lastError = "unknown error";
  for (const delay of OFFERINGS_RETRY_DELAYS_MS) {
    if (delay > 0) await sleep(delay);
    try {
      await ensureConfigured();
      const { Purchases } = await import("@revenuecat/purchases-capacitor");
      const offerings = await Purchases.getOfferings();
      const current = offerings.current;
      if (!current) {
        lastError = "no current offering returned";
        continue;
      }
      const packages: IAPPackage[] = current.availablePackages.map(
        (pkg: any) => ({
          identifier: pkg.identifier,
          product: {
            identifier: pkg.product.identifier,
            priceString: pkg.product.priceString,
            title: pkg.product.title,
          },
          raw: pkg,
          kind: "package" as const,
        })
      );
      if (packages.length === 0) {
        lastError = "current offering has no packages";
        continue;
      }
      return { packages, error: null };
    } catch (err) {
      lastError = errorMessage(err);
      console.error("loadIAPPackages attempt failed:", lastError);
    }
  }
  console.error("loadIAPPackages gave up on offerings:", lastError);

  // Offerings failed -- try StoreKit directly before giving up.
  const direct = await loadProductsDirect();
  const diag = await iapDiagnostics();
  if (direct.length > 0) {
    reportIAPProblem(
      "offerings_failed_products_ok",
      `${lastError} | direct=${direct.length} | ${diag}`
    );
    return { packages: direct, error: null };
  }
  reportIAPProblem("all_failed", `${lastError} | direct=0 | ${diag}`);
  return { packages: [], error: lastError };
}

/**
 * Backwards-compatible form of loadIAPPackages(): just the packages, [] on
 * failure. Prefer loadIAPPackages() in UI code so a failure can be shown.
 */
export async function getIAPPackages(): Promise<IAPPackage[]> {
  const { packages } = await loadIAPPackages();
  return packages;
}

export type PurchaseResult =
  | { ok: true; tier: TierId }
  | { ok: false; cancelled: boolean; error?: string };

/**
 * Purchase a package. Resolves once StoreKit's sheet completes. The
 * authoritative plan update happens server-side via the RevenueCat webhook
 * (see app/api/revenuecat/webhook/route.ts) -- this return value is only
 * for optimistic UI (spinner -> "you're in"), not the source of truth.
 */
export async function purchaseIAPPackage(
  pkg: IAPPackage
): Promise<PurchaseResult> {
  if (!isIOSApp()) return { ok: false, cancelled: false, error: "not-ios" };
  try {
    await ensureConfigured();
    const { Purchases } = await import("@revenuecat/purchases-capacitor");
    const { customerInfo } =
      pkg.kind === "product"
        ? await Purchases.purchaseStoreProduct({ product: pkg.raw as any })
        : await Purchases.purchasePackage({ aPackage: pkg.raw as any });
    const tier = tierFromEntitlements(customerInfo.entitlements.active);
    return { ok: true, tier };
  } catch (err: any) {
    // RevenueCat sets userCancelled on the error when the user dismisses the
    // native sheet -- that's expected/frequent and not a real failure.
    if (err?.userCancelled) {
      return { ok: false, cancelled: true };
    }
    const message = errorMessage(err);
    console.error("purchaseIAPPackage failed:", message);
    return { ok: false, cancelled: false, error: message };
  }
}

/** Re-sync entitlements after e.g. returning from the App Store subscription-management screen. */
export async function restoreIAPPurchases(): Promise<PurchaseResult> {
  if (!isIOSApp()) return { ok: false, cancelled: false, error: "not-ios" };
  try {
    await ensureConfigured();
    const { Purchases } = await import("@revenuecat/purchases-capacitor");
    const customerInfo = await Purchases.restorePurchases();
    const tier = tierFromEntitlements(customerInfo.customerInfo.entitlements.active);
    return { ok: true, tier };
  } catch (err: any) {
    const message = errorMessage(err);
    console.error("restoreIAPPurchases failed:", message);
    return { ok: false, cancelled: false, error: message };
  }
}

/**
 * Open the native "Manage Subscriptions" screen (App Store account settings).
 *
 * The RevenueCat Capacitor plugin has no showManageSubscriptions() method --
 * that's a native-SDK-only call. The supported cross-platform way is to read
 * CustomerInfo.managementURL (an apps.apple.com/account/subscriptions link
 * for App Store subscriptions) and open it, same as every other external
 * link in this app (see SubscriptionCard.tsx, PaywallOverlay.tsx, etc.).
 */
export async function showManageSubscriptions(): Promise<void> {
  if (!isIOSApp()) return;
  await ensureConfigured();
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { customerInfo } = await Purchases.getCustomerInfo();
  if (!customerInfo.managementURL) {
    console.error("showManageSubscriptions: no managementURL on CustomerInfo");
    return;
  }
  const { Browser } = await import("@capacitor/browser");
  await Browser.open({ url: customerInfo.managementURL });
}

// Thin adapter from RevenueCat's CustomerInfo.entitlements.active shape
// (an object keyed by entitlement id) to the shared tierFromEntitlementIds()
// in lib/plans.ts, which both this file and the server-side webhook use.
function tierFromEntitlements(
  activeEntitlements: Record<string, unknown>
): TierId {
  return tierFromEntitlementIds(Object.keys(activeEntitlements));
}
