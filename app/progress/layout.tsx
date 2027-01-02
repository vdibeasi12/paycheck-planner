import type { Metadata } from "next"

// Jan 2 2027 (copied from app/safe-to-spend/layout.tsx): gives this page its own browser-tab title. Before
// this, every page in the app showed the homepage title, so open tabs and
// browser history all looked the same. Title only; the page is unchanged.
export const metadata: Metadata = {
  title: "Progress - Paycheck Planner",
}

export default function ProgressLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
