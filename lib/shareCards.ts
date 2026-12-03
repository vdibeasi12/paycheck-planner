// lib/shareCards.ts
//
// Dec 2 2026. Shareable result cards for the free calculators: after someone
// runs the debt payoff or savings goal calculator, they can post a branded
// image of their result ("Debt-free by March 2029"). Each one that gets
// posted puts the site's address in front of that person's followers.
//
// SECURITY / HONESTY RULE: the image route (app/api/share-card) never prints
// text it was handed. It takes the raw calculator INPUTS, validates them as
// numbers in sane ranges, recomputes the result with the calculator's own
// math, and prints that. Nobody can use the endpoint to stamp arbitrary words
// on an image served from paycheckplanner.ai, and a card can never disagree
// with the calculator that produced it.

import { simulateDebtPayoff } from "./debtPayoffSimple"

export type ShareKind = "debt-payoff" | "savings-goal"

export type ShareCardContent = {
  kind: ShareKind
  eyebrow: string
  headline: string
  lines: string[]
  cta: string
  // Without protocol, for printing on the card.
  displayUrl: string
  // Calculator path, for links.
  path: string
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

const MAX_AMOUNT = 10_000_000

export function wholeDollars(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US")
}

// "YYYY-MM" for the month a calculation starts in.
export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

export function parseMonthKey(s: string | null | undefined): { year: number; month: number } | null {
  if (!s || !/^\d{4}-\d{2}$/.test(s)) return null
  const year = Number(s.slice(0, 4))
  const month = Number(s.slice(5, 7)) - 1
  if (year < 2000 || year > 2100 || month < 0 || month > 11) return null
  return { year, month }
}

// Month label `monthsAhead` months after the start month: "March 2029".
export function monthLabelAfter(start: { year: number; month: number }, monthsAhead: number): string {
  const idx = start.year * 12 + start.month + monthsAhead
  return `${MONTHS[idx % 12]} ${Math.floor(idx / 12)}`
}

export function durationLabel(months: number): string {
  const y = Math.floor(months / 12)
  const m = months % 12
  const parts: string[] = []
  if (y > 0) parts.push(`${y} year${y === 1 ? "" : "s"}`)
  if (m > 0 || y === 0) parts.push(`${m} month${m === 1 ? "" : "s"}`)
  return parts.join(" ")
}

function num(v: string | null | undefined): number | null {
  if (v == null || v === "") return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function percent(n: number): string {
  // 22 -> "22%", 22.9 -> "22.9%", 19.99 -> "19.99%"
  return `${Math.round(n * 100) / 100}%`
}

export function debtPayoffCard(input: { balance: number; apr: number; payment: number; start: { year: number; month: number } }): ShareCardContent | null {
  const { balance, apr, payment, start } = input
  if (!(balance > 0 && balance <= MAX_AMOUNT)) return null
  if (!(apr >= 0 && apr <= 100)) return null
  if (!(payment > 0 && payment <= MAX_AMOUNT)) return null
  const r = simulateDebtPayoff(balance, apr, payment)
  if (r.neverPaysOff || r.months <= 0) return null
  return {
    kind: "debt-payoff",
    eyebrow: "My debt-free date",
    headline: monthLabelAfter(start, r.months),
    lines: [
      `${wholeDollars(balance)} at ${percent(apr)} APR`,
      `${wholeDollars(payment)} a month for ${durationLabel(r.months)}`,
      `Total interest: ${wholeDollars(r.totalInterest)}`,
    ],
    cta: "Find your debt-free date, free",
    displayUrl: "paycheckplanner.ai/calculators/debt-payoff",
    path: "/calculators/debt-payoff",
  }
}

export function savingsGoalCard(input: { goal: number; saved: number; monthly: number; start: { year: number; month: number } }): ShareCardContent | null {
  const { goal, saved, monthly, start } = input
  if (!(goal > 0 && goal <= MAX_AMOUNT)) return null
  if (!(saved >= 0 && saved < goal)) return null
  if (!(monthly > 0 && monthly <= MAX_AMOUNT)) return null
  // Same formula as SavingsGoalCalculator's "I have a monthly amount" mode.
  const months = Math.ceil((goal - saved) / monthly)
  if (months <= 0 || months > 600) return null
  const lines = [`${wholeDollars(goal)} savings goal`, `${wholeDollars(monthly)} a month for ${durationLabel(months)}`]
  if (saved > 0) lines.push(`${wholeDollars(saved)} already saved`)
  return {
    kind: "savings-goal",
    eyebrow: "Goal reached by",
    headline: monthLabelAfter(start, months),
    lines,
    cta: "Plan your own savings goal, free",
    displayUrl: "paycheckplanner.ai/calculators/savings-goal",
    path: "/calculators/savings-goal",
  }
}

// Query string the client builds and the image route parses. Kept in one
// file so the two can never drift.
export function shareQuery(kind: "debt-payoff", v: { balance: number; apr: number; payment: number; start: string }): string
export function shareQuery(kind: "savings-goal", v: { goal: number; saved: number; monthly: number; start: string }): string
export function shareQuery(kind: ShareKind, v: Record<string, number | string>): string {
  const p = new URLSearchParams({ kind })
  if (kind === "debt-payoff") {
    p.set("b", String(v.balance))
    p.set("r", String(v.apr))
    p.set("p", String(v.payment))
  } else {
    p.set("g", String(v.goal))
    p.set("s", String(v.saved))
    p.set("m", String(v.monthly))
  }
  p.set("t", String(v.start))
  return p.toString()
}

export function cardFromQuery(params: URLSearchParams): ShareCardContent | null {
  const start = parseMonthKey(params.get("t"))
  if (!start) return null
  const kind = params.get("kind")
  if (kind === "debt-payoff") {
    const balance = num(params.get("b"))
    const apr = num(params.get("r"))
    const payment = num(params.get("p"))
    if (balance == null || apr == null || payment == null) return null
    return debtPayoffCard({ balance, apr, payment, start })
  }
  if (kind === "savings-goal") {
    const goal = num(params.get("g"))
    const saved = num(params.get("s")) ?? 0
    const monthly = num(params.get("m"))
    if (goal == null || monthly == null) return null
    return savingsGoalCard({ goal, saved, monthly, start })
  }
  return null
}

// The caption that goes along with the image when shared.
export function shareText(card: ShareCardContent): string {
  return `${card.eyebrow}: ${card.headline}. ${card.lines.join(". ")}. ${card.cta}:`
}

export const SHARE_LINK_SUFFIX = "?utm_source=share&utm_medium=calculator"
