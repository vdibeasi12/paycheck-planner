import type { Metadata } from "next"

// The contact page is a client component and can't export metadata itself,
// so its title and description live here. Nov 29 2026: it was inheriting
// the homepage title, one of 7 pages sharing it in Search Console.
export const metadata: Metadata = {
  title: "Contact Paycheck Planner - Support and Feedback",
  description:
    "Send the Paycheck Planner team a question about your account or billing, a bug report, or a feature request.",
}

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
