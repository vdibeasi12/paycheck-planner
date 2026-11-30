import type { Metadata } from "next"

// Nov 29 2026: gives this logged-in page its own browser-tab title. Before
// this, every page in the app showed the homepage title, so open tabs and
// browser history all looked the same. Title only; the page is unchanged.
export const metadata: Metadata = {
  title: "Bills & Debts - Paycheck Planner",
}

export default function BillsDebtsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
