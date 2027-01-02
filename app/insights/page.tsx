import { redirect } from "next/navigation"

// Jan 2 2027 (audit Phase 4, R10): the Insights breakdown (income, bills and
// debt overview, the two charts and the summary download) now lives on the
// Progress page, so this old address sends people there.
export default function InsightsPage() {
  redirect("/progress#breakdown")
}
