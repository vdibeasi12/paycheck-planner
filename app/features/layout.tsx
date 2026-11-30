import type { Metadata } from "next"

// Title, description and canonical for /features. Nov 29 2026: added the
// title/description (it was inheriting the homepage's), then updated them to
// match the rewritten page.
export const metadata: Metadata = {
  title: "Paycheck Planner Features - Safe to Spend, Debt Payoff, Bills",
  description:
    "Safe to Spend, Paycheck Shield, bill-to-paycheck planning, snowball and avalanche debt payoff, account sync and AI help, each labeled with the plan that includes it.",
  alternates: {
    canonical: "/features",
  },
}

export default function FeaturesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
