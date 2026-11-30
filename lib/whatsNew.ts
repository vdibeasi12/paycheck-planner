// lib/whatsNew.ts
//
// Nov 30 2026 (Vince: "I wanted to make sure this new build was mentioned in
// the app somewhere"). One list of release notes, newest first. It feeds:
//  - the /whats-new page (every entry), and
//  - the one-time "New" banner on the Dashboard (the newest entry only,
//    until the user dismisses it -- see app/components/WhatsNewBanner.tsx).
//
// To announce a future release: add an entry at the TOP with a new, unique
// id. The banner reappears for everyone because the id changed. Plain
// language, written for customers, no internal names.

export type WhatsNewEntry = {
  id: string // unique and never reused; the banner remembers dismissals by id
  date: string // YYYY-MM-DD
  title: string
  summary: string
  items: string[]
  link?: { href: string; label: string }
  // Shown as a small tag when a feature needs a paid plan.
  plan?: string
}

export const WHATS_NEW: WhatsNewEntry[] = [
  {
    id: "2026-11-30-ai-money-assistant",
    date: "2026-11-30",
    title: "Meet your AI Money Assistant",
    summary:
      "Like having a CFO in your pocket. Ask \"Can I afford this?\" or \"What's due before payday?\" and get answers worked out from your own balances, paychecks, bills and debts.",
    items: [
      "Answers use the same numbers you see in the app: Safe to Spend, your tightest day, upcoming bills, debts and payoff dates.",
      "Starter questions to get you going, and short answers that show the math.",
      "You decide whether AI features can use your information, and you can stop sharing at any time.",
    ],
    link: { href: "/ai-chat", label: "Try the AI Money Assistant" },
    plan: "Accelerate",
  },
  {
    id: "2026-11-29-faster-and-brighter",
    date: "2026-11-29",
    title: "A faster, more colorful app",
    summary: "Quicker page changes, a fixed light mode, and color that makes the app easier to read at a glance.",
    items: [
      "Pages respond the moment you tap them, and the Dashboard and Safe to Spend load about twice as fast.",
      "Light mode fixed throughout -- no more dark boxes or hard-to-read text.",
      "Color-coded menu and dashboard tiles, plus a green Safe to Spend banner when you're in good shape.",
      "The Snowball & Avalanche card now shows your real debt-free date and total interest for each strategy.",
    ],
    link: { href: "/dashboard", label: "Open your Dashboard" },
  },
]

export const LATEST_WHATS_NEW: WhatsNewEntry = WHATS_NEW[0]

export function formatWhatsNewDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
}
