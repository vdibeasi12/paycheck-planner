// lib/blogPitches.ts
// Jan 2 2027 (Vince: "the blogs should also act as good info plus
// advertising"). Each post now carries two short, clearly labeled call-outs
// for the Paycheck Planner feature that solves the problem the post is
// about: a one-line note partway through and a card at the end. The copy
// only describes features that exist today, and says which plan includes
// them, so nothing here over-promises.

import type { BlogCategory, BlogPost } from "./blog"

export type PitchKey = Exclude<NonNullable<BlogPost["pitch"]>, "none">

export type Pitch = {
  // The one-liner shown partway through the article.
  inline: string
  headline: string
  body: string
  bullets: string[]
}

export const PITCHES: Record<PitchKey, Pitch> = {
  safeToSpend: {
    inline: "Paycheck Planner does this math for you: it subtracts every bill due before payday and shows what's safe to spend.",
    headline: "Know what's safe to spend before every payday",
    body: "Add your paychecks, bills and checking balance once. Paycheck Planner subtracts everything due before your next paycheck and shows the one number you can spend without coming up short.",
    bullets: [
      "Safe to Spend updates as soon as a bill or balance changes",
      "Paycheck Shield checks your next four paychecks ahead of time",
      "Free plan, no card needed, on the web, iPhone and Android",
    ],
  },
  paychecks: {
    inline: "Paycheck Planner lines every bill up with the paycheck that pays it, weekly, biweekly or twice a month.",
    headline: "Match every bill to the paycheck that pays it",
    body: "Whether you're paid weekly, every two weeks or twice a month, Paycheck Planner puts each bill on a payday and warns you weeks ahead if one paycheck is going to come up short.",
    bullets: [
      "Weekly, every-two-weeks, twice-a-month and monthly pay",
      "A payday calendar with every bill and debt payment on it",
      "Free plan, no card needed",
    ],
  },
  payoff: {
    inline: "Paycheck Planner shows how much extra you can put toward debt without missing a bill.",
    headline: "Pay down debt faster without missing a bill",
    body: "Add your balances, rates and minimum payments. Paycheck Planner shows how much extra you can safely send to debt without shorting a bill before payday, and on Accelerate it maps out your debt-free date.",
    bullets: [
      "A safe extra-payment amount that never leaves a bill uncovered",
      "Debt-free date with snowball and avalanche plans on Accelerate",
      "Free plan covers up to 3 debts, no card needed",
    ],
  },
  credit: {
    inline: "Paycheck Planner tells you how much extra you can put on a card this month without shorting a bill.",
    headline: "Pay your cards down without coming up short",
    body: "Paycheck Planner knows every bill due before your next paycheck, so it can show how much extra you can put toward a credit card today without shorting anything. On Accelerate it also shows when each card will be paid off.",
    bullets: [
      "A safe extra-payment amount based on your real bills and balance",
      "Payoff dates for every card, with avalanche and snowball, on Accelerate",
      "Free plan covers up to 3 debts, no card needed",
    ],
  },
  savings: {
    inline: "Paycheck Planner keeps savings separate from spending money, so you can save without guessing.",
    headline: "Save without guessing what you can afford",
    body: "Paycheck Planner never counts your savings as spending money, and shows what's left after every bill until payday, so you can pick a savings amount you won't have to take back.",
    bullets: [
      "Savings goals with progress you can see",
      "Savings accounts are never counted as spendable",
      "Free plan, no card needed",
    ],
  },
  freedom: {
    inline: "Paycheck Planner turns big money goals into paycheck-sized steps you can actually follow.",
    headline: "Turn big goals into paycheck-sized steps",
    body: "Paycheck Planner plans each paycheck around your bills, debts and goals, and on Accelerate the AI Money Assistant answers questions like \"am I on track?\" from your own numbers.",
    bullets: [
      "Every paycheck planned around your real bills and debts",
      "Savings goals and debt balances in one place",
      "Free plan, no card needed; AI assistant on Accelerate",
    ],
  },
}

const BY_CATEGORY: Record<BlogCategory, PitchKey> = {
  Paychecks: "paychecks",
  Budgeting: "safeToSpend",
  Debt: "payoff",
  Saving: "savings",
  Credit: "credit",
  "Financial Freedom": "freedom",
}

export function pitchFor(post: Pick<BlogPost, "pitch" | "category">): Pitch | null {
  if (post.pitch === "none") return null
  return PITCHES[post.pitch ?? BY_CATEGORY[post.category]]
}

// Sign-up link that records which post sent the reader (AttributionCapture
// reads the utm_* parameters).
export function pitchSignupHref(slug: string): string {
  return `/signup?utm_source=blog&utm_medium=article&utm_campaign=${encodeURIComponent(slug)}`
}

// Where the article's inline note goes: before its second section heading,
// so the reader has had the first section's answer before seeing it.
export function splitForInlinePitch(html: string): [string, string] | null {
  const first = html.indexOf("<h2")
  if (first < 0) return null
  const second = html.indexOf("<h2", first + 3)
  if (second < 0) return null
  return [html.slice(0, second), html.slice(second)]
}
