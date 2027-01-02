import { redirect } from "next/navigation"

// Jan 2 2027 (audit Phase 4, R10): Debt Analytics is now a section of the
// Debt page (app/components/DebtAnalytics.tsx), so this old address sends
// people there.
export default function AnalyticsPage() {
  redirect("/debt#analytics")
}
