import type { Metadata } from "next"

// The features page is a client component and can't export metadata itself.
// Nov 29 2026: added title/description -- it was inheriting the homepage's.
export const metadata: Metadata = {
  title: "Paycheck Planner Features - Debt Payoff, Bill Scanning, AI Tips",
  description:
    "Compare snowball and avalanche debt payoff side by side, scan bills with your phone camera, track net worth on one dashboard, and get AI money recommendations.",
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
