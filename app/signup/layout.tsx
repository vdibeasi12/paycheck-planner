import type { Metadata } from "next"

// Dec 7 2026: a sign-in form has nothing for a search result to show, and
// Search Console was listing it among "Crawled - currently not indexed."
// noindex keeps it out of the index; follow keeps its links counted.
export const metadata: Metadata = {
  alternates: {
    canonical: "/signup",
  },
  robots: { index: false, follow: true },
}

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
