import { redirect } from "next/navigation"

// app/ai-advisor/page.tsx
//
// Nov 30 2026. This was an old, unlinked description page for the AI chat
// ("AI Financial Advisor") that no longer matched the feature: it promised a
// free chat, and it said nothing about the assistant now answering from the
// user's own numbers. Nothing in the app links here any more, so anyone who
// still has the old address is sent straight to the real thing.
export default function AIAdvisorPage() {
  redirect("/ai-chat")
}
