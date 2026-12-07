import type { Metadata } from "next"

// Dec 7 2026: a password-reset form has nothing for a search result to show.
// noindex keeps it out of Google's index; follow keeps its links counted.
// (The page itself is a client component, so its metadata lives here.)
export const metadata: Metadata = {
  title: "Reset your password - Paycheck Planner",
  robots: { index: false, follow: true },
}

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
