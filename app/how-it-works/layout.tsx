import type { Metadata } from "next"

// Title, description and canonical for /how-it-works (Nov 30 2026). The page
// itself is a client component (it dates the example household to today), so
// the metadata lives here, the same pattern as app/features/layout.tsx.
export const metadata: Metadata = {
  title: "How Paycheck Planner Works - Plan Every Paycheck Before It Lands",
  description:
    "Add your paychecks, bills and debts, and Paycheck Planner shows what each paycheck has to cover, what is safe to spend, how strong your plan is, and when you will be debt-free.",
  alternates: {
    canonical: "/how-it-works",
  },
}

export default function HowItWorksLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
