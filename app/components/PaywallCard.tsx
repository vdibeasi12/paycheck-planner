"use client"

import { useEffect } from "react"
import { useIsNativeApp } from "@/lib/platform"
import { trackUpgradePrompt } from "@/lib/trackClient"
import UpgradeButton from "@/app/components/UpgradeButton"
import { getDebtSummary } from "@/lib/previewEngine"
import { Debt } from "@/lib/financeEngine"
import { TIERS, effectiveMonthly } from "@/lib/plans"

export default function PaywallCard({
  user,
  debts,
}: {
  user: any
  debts: Debt[]
}) {
  const native = useIsNativeApp()
  // Jan 2 2027 (audit Phase 4): counted in the admin's upgrade-prompt funnel.
  useEffect(() => {
    trackUpgradePrompt("viewed", "home_paywall_card")
  }, [])
  const summary = getDebtSummary(debts)

  // Single source of truth: the Premium tier drives the price shown here,
  // so this card can never drift from /pricing or Stripe again.
  const premium = TIERS.find((t) => t.id === "premium")!
  const annualMonthly = effectiveMonthly(premium.priceAnnual)

  return (
    <div className="bg-white p-8 rounded-xl shadow text-center max-w-xl mx-auto">
      {/* HEADLINE */}
      <h2 className="text-2xl font-bold mb-2">
        You could be debt-free in {summary.months} months
      </h2>

      {/* URGENCY */}
      <p className="text-red-500 font-medium mb-4">
        You're paying about ${summary.monthlyInterest}/month in interest
      </p>

      {/* VALUE */}
      <p className="text-gray-500 mb-6">
        Stop wasting money on interest. Unlock your full payoff plan and eliminate debt faster.
      </p>

      {/* FEATURES */}
      <div className="text-left mb-6 space-y-2">
        <p>{"\u2713"} Full payoff timeline</p>
        <p>{"\u2713"} Strategy comparison (snowball vs avalanche)</p>
        <p>{"\u2713"} Interest savings breakdown</p>
        <p>{"\u2713"} Financial stress test</p>
      </div>

      {/* PRICE + CTA. No prices or purchase action inside the native shell
          (App Store 3.1.1) -- show a manage-on-web note instead. */}
      {native === false ? (
        <>
          <div className="mb-6">
            <p className="text-3xl font-bold">${premium.priceMonthly}/month</p>
            <p className="text-green-600 font-medium">
              or ${premium.priceAnnual}/year {"\u2014"} just ${annualMonthly}/mo, billed yearly
            </p>
          </div>

          <div onClickCapture={() => trackUpgradePrompt("clicked", "home_paywall_card")}>
            <UpgradeButton />
          </div>

          <p className="text-xs text-gray-400 mt-4">
            Cancel anytime. No risk.
          </p>
        </>
      ) : (
        <p className="text-sm text-gray-500 mb-2">
          Manage your plan on the web at paycheckplanner.ai
        </p>
      )}
    </div>
  )
}