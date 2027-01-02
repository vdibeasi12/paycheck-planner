import { redirect } from "next/navigation"

// Jan 2 2027 (product audit, Phase 1; Vince approved folding it in):
// Survival Mode showed the same lib/safeToSpend.ts numbers as the Safe to
// Spend page, on a page of its own, and was the only place the checking and
// savings balance editor lived. Both now live on /safe-to-spend -- the
// balance editor under "Your balances", and the risk banner and "then what"
// lookahead in the detailed view -- so this route only forwards there.
// Kept (not deleted) so bookmarks, emails and old app builds still land
// somewhere useful.
export default function SurvivalModePage() {
  redirect("/safe-to-spend#balances")
}
