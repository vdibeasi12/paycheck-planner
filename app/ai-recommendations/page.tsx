import { redirect } from "next/navigation"

// Jan 2 2027 (product audit, Phase 1): this page was an unfinished demo --
// it showed made-up figures ($45,000 of debt, $5,000 a month of income) and
// hard-coded suggestions to any signed-in user who typed the URL. It was not
// linked from anywhere. The AI Money Assistant answers from the user's real
// numbers (lib/financialContext.ts), so this address now goes there.
export default function AIRecommendationsPage() {
  redirect("/ai-chat")
}
