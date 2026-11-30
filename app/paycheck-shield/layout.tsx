import type { Metadata } from "next"

// Nov 29 2026: gives this logged-in page its own browser-tab title. Before
// this, every page in the app showed the homepage title, so open tabs and
// browser history all looked the same. Title only; the page is unchanged.
export const metadata: Metadata = {
  title: "Paycheck Shield - Paycheck Planner",
}

export default function PaycheckShieldLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
