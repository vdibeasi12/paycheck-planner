import type { Metadata } from "next"

// Jan 2 2027: gives the admin page its own browser-tab title. The page is a
// client component, so it can't export metadata itself and was showing the
// homepage title. Also keeps search engines from indexing it (it already
// requires an admin sign-in). Title and robots only; the page is unchanged.
export const metadata: Metadata = {
  title: "Admin - Paycheck Planner",
  robots: { index: false, follow: false },
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
