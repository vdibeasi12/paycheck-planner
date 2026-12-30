// app/api/stripe/checkout/route.ts
import Stripe from "stripe"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { planForPriceId } from "@/lib/plans"
import { track } from "@/lib/track"
import { cookies } from "next/headers"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2026-02-25.clover",
})

export async function POST(req: Request) {
  try {
    // Body is optional; UpgradeButton sends nothing, PaywallOverlay sends { priceId }.
    let priceId: string | undefined
    try {
      const body = await req.json()
      priceId = body?.priceId
    } catch {
      priceId = undefined
    }

    // Default to Premium monthly when no price is specified.
    priceId =
      priceId || process.env.NEXT_PUBLIC_STRIPE_PREMIUM_MONTHLY || undefined

    if (!priceId) {
      // This is almost always a missing env var in the deploy, which is why
      // the button looked like it "did nothing." Make it loud in the logs.
      console.error(
        "Checkout: no priceId in body and NEXT_PUBLIC_STRIPE_PREMIUM_MONTHLY is unset"
      )
      return NextResponse.json({ error: "No price configured" }, { status: 400 })
    }

    // Resolve the plan now so the webhook never has to guess later.
    // (Unknown price -> null; we still let checkout proceed and let the
    // webhook fall back to reading the price off the subscription.)
    const plan = planForPriceId(priceId)

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000"

    // Stripe metadata values must be strings; only include plan when known.
    const metadata: Record<string, string> = {
      userId: user.id,
      priceId,
    }
    if (plan) metadata.plan = plan

    // FirstPromoter referral attribution (Sep 12 2026). fpr.js sets a
    // _fprom_tid cookie in the browser when a visitor arrives on an affiliate
    // link; FirstPromoter then matches a Stripe payment to that affiliate by
    // reading fp_tid out of the session metadata.
    //
    // Read from the cookie SERVER-SIDE rather than having the client post the
    // tid up with the request, which is the other pattern in their docs. This
    // route is called from several places -- UpgradeButton, PaywallOverlay,
    // the pricing page -- and threading fp_tid through every one of them is
    // three chances to forget it in a file nobody touches for months. The
    // cookie is already on the request; taking it here covers every entry
    // point at once, including any added later.
    //
    // Absent for the large majority of checkouts (anyone who did not arrive
    // on a referral link), which is why it is only set when present: an empty
    // string in Stripe metadata is a value, not a blank, and would show up as
    // a referral with no affiliate.
    const fpTid = (await cookies()).get("_fprom_tid")?.value
    if (fpTid) metadata.fp_tid = fpTid

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cancel`,
      customer_email: user.email ?? undefined,
      client_reference_id: user.id,
      metadata,
      subscription_data: { metadata },
      // Shows Stripe's own "Add promotion code" field on the hosted checkout
      // page (Dec 30 2026, for the Uneed launch deal). Only codes that exist
      // as active promotion codes in the Stripe dashboard are accepted, so
      // this exposes nothing until a code is created there.
      allow_promotion_codes: true,
    })

    // Fires once a real Stripe Checkout Session exists -- the "Checkout
    // Started" stage between Activated and Paid in the funnel. Deliberately
    // placed here rather than relying only on UpgradeButton's client-side
    // trackCta('upgrade'): this fires from every checkout entry point
    // (UpgradeButton, PaywallOverlay, pricing page), survives ad blockers
    // that can drop client-side beacons, and only counts a checkout that
    // actually reached Stripe -- not just a button click. (Aug 23 2026
    // conversion-optimization pass.)
    await track("checkout_started", {
      userId: user.id,
      metadata: { plan: plan ?? null, priceId },
    })

    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error("Checkout error:", err)
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    )
  }
}
