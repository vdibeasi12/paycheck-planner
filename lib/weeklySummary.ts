// lib/weeklySummary.ts
//
// Nov 30 2026 (Phase 4 of the product audit). The weekly progress email.
//
// Notification Settings has had a "Weekly summary (email)" switch
// (notification_preferences.email_weekly_summary) for a long time, but
// nothing ever sent it. This is that email: where the user stands this week,
// worked out with the SAME engines the app's pages use, so the email can
// never disagree with the screen:
//
//  - Safe to Spend and what is due before the next paycheck -> lib/paydayBrief.ts
//    (computeSafeToSpend + resolveStartingCash + the per-account split).
//  - Everything due in the next 7 days -> the same balance timeline.
//  - Paycheck Shield score and the soonest paycheck at risk ->
//    lib/planResilience.ts with the same inputs as the Paycheck Shield page.
//  - Debts: total owed and minimums (Free), plus the projected debt-free date
//    at minimum payments from lib/payoffSimulate.ts for plans that include
//    the payoff tools (Snowball/Avalanche is Accelerate in lib/featureGuide.ts).
//  - Savings goals: saved vs target, as entered.
//
// Every projected figure is labeled "projected" in the email. Nothing is read
// from a bank.
//
// buildWeeklySummary() is pure (no database, no clock) and is tested in
// lib/__tests__/weeklySummary.test.ts. The cron
// (app/api/cron/weekly-summary) loads the rows and renders the HTML.

import { buildPaydayBrief, type PlanInputs } from "./paydayBrief"
import { computeSafeToSpend, withStartingCash } from "./safeToSpend"
import { resolveStartingCash, savingsAccountIdsOf } from "./cashBalance"
import { computePlanResilience, computeAccountSplitPlanResilience, nearestWeakCycle } from "./planResilience"
import { simulate, monthLabel, type Debt } from "./payoffSimulate"
import { toISODate } from "./paycheckCycles"
import { canUseAvalanche } from "./permissions"

const WEEK_DAYS = 7
const MAX_DUE_ITEMS = 8
const MAX_GOALS = 3

export type WeeklyDueItem = { dateISO: string; name: string; amount: number; kind: "bill" | "debt" }

export type WeeklySummary = {
  todayISO: string
  // Projected Safe to Spend right now (the tightest account's, when bills are
  // split across checking accounts) and the day it bottoms out.
  safeToSpend: number
  lowestISO: string | null
  isSplit: boolean
  usesEnteredBalance: boolean
  nextPaycheckISO: string | null
  // Bills and debt payments due from today until the next paycheck.
  dueBeforeNextPaycheck: number
  // Bills and debt payments in the next 7 days, in date order.
  dueThisWeek: WeeklyDueItem[]
  dueThisWeekMore: number
  dueThisWeekTotal: number
  shield: {
    score: number
    atRiskISO: string | null
    atRiskLevel: "breaks" | "tight" | null
    atRiskBalance: number | null
  } | null
  debts: {
    count: number
    totalOwed: number
    monthlyMinimums: number
    // Only for plans with the payoff tools; null otherwise or when minimums
    // never pay a debt off.
    debtFreeLabel: string | null
    minimumsNeverPayOff: boolean
  } | null
  goals: { title: string; saved: number; target: number }[]
}

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number)
  return toISODate(new Date(y, m - 1, d + days))
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function buildWeeklySummary(inputs: PlanInputs, today: Date, plan: string): WeeklySummary | null {
  const { income, bills, debts, goals, cashAccounts } = inputs
  const todayISO = toISODate(today)

  // Safe to Spend + what's due before payday: the same function the payday
  // reminder uses, run as of today.
  const brief = buildPaydayBrief(inputs, today)
  if (!brief) return null

  // The timeline for "this week" (pooled: every bill and debt, whichever
  // account it is paid from).
  const checking = cashAccounts.filter((a) => a.kind === "checking")
  const savingsAccountIds = savingsAccountIdsOf(cashAccounts)
  let pooled = computeSafeToSpend({
    income: income as any,
    bills: bills as any,
    debts: debts as any,
    goals: goals as any,
    today,
  })
  const startingCash = resolveStartingCash(
    checking,
    { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds },
    pooled.lastPaycheckAmount
  )
  pooled = withStartingCash(pooled, startingCash)

  const weekEnd = addDaysISO(todayISO, WEEK_DAYS - 1)
  const week = (pooled.timeline?.events ?? [])
    .filter((e) => (e.kind === "bill" || e.kind === "debt") && e.date >= todayISO && e.date <= weekEnd)
    .map((e) => ({ dateISO: e.date, name: String(e.name || (e.kind === "bill" ? "Bill" : "Debt payment")), amount: round2(Math.abs(e.delta)), kind: e.kind as "bill" | "debt" }))
  const dueThisWeekTotal = round2(week.reduce((s, e) => s + e.amount, 0))

  // Paycheck Shield, exactly as app/paycheck-shield/page.tsx computes it
  // (real checking balance, 0 fallback; per-account when split, the weakest
  // account deciding the score).
  let shield: WeeklySummary["shield"] = null
  const split = computeAccountSplitPlanResilience({
    checkingAccounts: checking,
    income: income as any,
    bills: bills as any,
    debts: debts as any,
    goals: goals as any,
    todayISO,
    today,
  })
  if (split.isSplit) {
    // The soonest risk across ALL accounts, not just the lowest-scoring one.
    let soonest: { iso: string; level: "breaks" | "tight"; balance: number } | null = null
    for (const a of split.accounts) {
      const r = nearestWeakCycle(a.result.cycles)
      if (r && (!soonest || r.cycle.date < soonest.iso)) soonest = { iso: r.cycle.date, level: r.level, balance: r.cycle.runningBalance }
    }
    if (split.weakestAccount) {
      shield = {
        score: split.overallStrengthScore,
        atRiskISO: soonest?.iso ?? null,
        atRiskLevel: soonest?.level ?? null,
        atRiskBalance: soonest ? round2(soonest.balance) : null,
      }
    }
  } else {
    const shieldCash = resolveStartingCash(
      checking,
      { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds },
      0
    )
    const r = computePlanResilience({
      income: income as any,
      bills: bills as any,
      debts: debts as any,
      goals: goals as any,
      today,
      startingCash: shieldCash.amount,
    })
    if (r.hasPlan) {
      const risk = nearestWeakCycle(r.cycles)
      shield = {
        score: r.strengthScore,
        atRiskISO: risk?.cycle.date ?? null,
        atRiskLevel: risk?.level ?? null,
        atRiskBalance: risk ? round2(risk.cycle.runningBalance) : null,
      }
    }
  }

  // Debts.
  const owed = debts.filter((d) => num(d.balance) > 0)
  let debtSummary: WeeklySummary["debts"] = null
  if (owed.length > 0) {
    let debtFreeLabel: string | null = null
    let minimumsNeverPayOff = false
    if (canUseAvalanche(plan)) {
      const active: Debt[] = owed.map((d) => ({
        id: String(d.id),
        name: d.name || "Debt",
        balance: num(d.balance),
        interest_rate: num(d.interest_rate),
        minimum_payment: num(d.minimum_payment),
        debt_type: d.debt_type ?? null,
        escrow_payment: d.escrow_payment == null ? null : num(d.escrow_payment),
      }))
      const start = new Date(today.getFullYear(), today.getMonth(), 1)
      const sim = simulate(active, "avalanche", 0, start, "rate")
      if (sim.nonAmortizing || sim.capped) minimumsNeverPayOff = true
      else debtFreeLabel = monthLabel(start, sim.months - 1)
    }
    debtSummary = {
      count: owed.length,
      totalOwed: round2(owed.reduce((s, d) => s + num(d.balance), 0)),
      monthlyMinimums: round2(owed.reduce((s, d) => s + num(d.minimum_payment), 0)),
      debtFreeLabel,
      minimumsNeverPayOff,
    }
  }

  const goalRows = goals
    .filter((g) => g.status !== "completed" && num(g.target_amount) > 0)
    .slice(0, MAX_GOALS)
    .map((g) => ({ title: String(g.title || "Goal"), saved: round2(num(g.current_amount)), target: round2(num(g.target_amount)) }))

  return {
    todayISO,
    safeToSpend: brief.safeToSpend,
    lowestISO: brief.lowestISO,
    isSplit: brief.isSplit,
    usesEnteredBalance: startingCash.source === "checking",
    nextPaycheckISO: brief.nextPaycheckISO,
    dueBeforeNextPaycheck: brief.dueBeforeNext,
    dueThisWeek: week.slice(0, MAX_DUE_ITEMS),
    dueThisWeekMore: Math.max(0, week.length - MAX_DUE_ITEMS),
    dueThisWeekTotal,
    shield,
    debts: debtSummary,
    goals: goalRows,
  }
}

// ---------------------------------------------------------------------------
// Email rendering. Kept here (not in the route) so the wording is tested with
// the numbers. Same dark card style as the payday and bill reminders.

function escapeHtml(s: unknown): string {
  return (s == null ? "" : String(s))
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function shortDate(iso: string | null): string {
  if (!iso) return ""
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
}

export function weeklySummarySubject(s: WeeklySummary, money: (n: number) => string): string {
  if (s.safeToSpend < 0) return "Your week: a payment looks short before " + shortDate(s.nextPaycheckISO)
  return "Your week: " + money(s.safeToSpend) + " projected safe to spend"
}

export function weeklySummaryHtml(
  s: WeeklySummary,
  opts: { name: string; appUrl: string; money: (n: number) => string; footer: string }
): string {
  const { money, appUrl } = opts
  // Color set on every cell: several email apps don't pass the card's text
  // color down into table cells, which left labels dark on the dark card.
  const cell = 'style="padding:6px 12px;border-bottom:1px solid #1f2937;color:#e5e7eb;"'
  const right = (color = "#e5e7eb") => 'style="padding:6px 12px;border-bottom:1px solid #1f2937;text-align:right;color:' + color + ';"'
  const row = (label: string, value: string, color?: string) =>
    "<tr><td " + cell + ">" + label + "</td><td " + right(color) + ">" + value + "</td></tr>"
  const table = (rows: string) => '<table style="border-collapse:collapse;width:100%;max-width:460px;"><tbody>' + rows + "</tbody></table>"
  const h3 = (t: string) => '<h3 style="margin:22px 0 6px;font-size:15px;color:#f9fafb;">' + t + "</h3>"
  const link = (path: string, text: string) => '<a style="color:#34d399;" href="' + appUrl + path + '">' + text + "</a>"

  const parts: string[] = []
  parts.push('<div style="font-family:Arial,Helvetica,sans-serif;color:#e5e7eb;background:#0b1220;padding:24px;border-radius:12px;">')
  parts.push('<h2 style="margin:0 0 8px;color:#34d399;">Your week in Paycheck Planner</h2>')
  parts.push("<p>Hi " + escapeHtml(opts.name) + ", here's where your plan stands this week.</p>")

  // Safe to Spend.
  parts.push(h3("Safe to Spend"))
  const stsColor = s.safeToSpend < 0 ? "#f87171" : "#34d399"
  let stsRows = row("Projected safe to spend" + (s.isSplit ? " (tightest account)" : ""), money(s.safeToSpend), stsColor)
  if (s.nextPaycheckISO) stsRows += row("Due before your " + escapeHtml(shortDate(s.nextPaycheckISO)) + " paycheck", money(s.dueBeforeNextPaycheck))
  parts.push(table(stsRows))
  if (s.safeToSpend < 0) {
    parts.push(
      '<p style="color:#fca5a5;">A scheduled payment is projected to come up ' +
        money(-s.safeToSpend) +
        " short" +
        (s.lowestISO ? " around " + escapeHtml(shortDate(s.lowestISO)) : "") +
        ". " +
        link("/safe-to-spend", "See what's due and your options") +
        ".</p>"
    )
  } else if (!s.usesEnteredBalance) {
    parts.push(
      '<p style="font-size:13px;color:#9ca3af;">This is estimated from your last paycheck because no checking balance is entered. ' +
        link("/safe-to-spend", "Add your balance") +
        " for a sharper number.</p>"
    )
  }

  // This week.
  parts.push(h3("Due in the next 7 days"))
  if (s.dueThisWeek.length === 0) {
    parts.push("<p>Nothing scheduled this week.</p>")
  } else {
    let rows = ""
    for (const e of s.dueThisWeek) rows += row(escapeHtml(shortDate(e.dateISO)) + " &middot; " + escapeHtml(e.name), money(e.amount))
    if (s.dueThisWeekMore > 0) rows += row("...and " + s.dueThisWeekMore + " more", "")
    rows += row("<strong>Total</strong>", "<strong>" + money(s.dueThisWeekTotal) + "</strong>")
    parts.push(table(rows))
  }

  // Paycheck Shield.
  if (s.shield) {
    parts.push(h3("Paycheck Shield"))
    let shieldRows = row("Plan strength score", s.shield.score + " / 100")
    if (s.shield.atRiskISO && s.shield.atRiskLevel) {
      shieldRows += row(
        "Paycheck to watch",
        escapeHtml(shortDate(s.shield.atRiskISO)) + (s.shield.atRiskLevel === "breaks" ? " (projected short)" : " (projected tight)"),
        s.shield.atRiskLevel === "breaks" ? "#f87171" : "#fbbf24"
      )
    }
    parts.push(table(shieldRows))
    parts.push(
      "<p>" +
        (s.shield.atRiskISO
          ? link("/paycheck-shield", "Open Paycheck Shield") + " to see what that paycheck has to cover and how to strengthen it."
          : "Every projected paycheck covers its bills before any surprise. " + link("/paycheck-shield", "See which surprises your plan can absorb") + ".") +
        "</p>"
    )
  }

  // Debts.
  if (s.debts) {
    parts.push(h3("Debts"))
    let debtRows =
      row("Total owed (" + s.debts.count + (s.debts.count === 1 ? " debt" : " debts") + ")", money(s.debts.totalOwed)) +
      row("Monthly minimums", money(s.debts.monthlyMinimums))
    if (s.debts.debtFreeLabel) debtRows += row("Projected debt-free at minimums", escapeHtml(s.debts.debtFreeLabel))
    parts.push(table(debtRows))
    if (s.debts.minimumsNeverPayOff) {
      parts.push('<p style="color:#fca5a5;">At the minimum payments, at least one debt never gets paid off. ' + link("/debt-payoff-plans", "See your payoff plan") + ".</p>")
    } else {
      parts.push("<p>" + link("/debt-payoff-plans", "See how an extra payment moves your debt-free date") + ".</p>")
    }
  }

  // Goals.
  if (s.goals.length > 0) {
    parts.push(h3("Savings goals"))
    let goalRows = ""
    for (const g of s.goals) {
      const pct = Math.max(0, Math.min(100, Math.round((g.saved / g.target) * 100)))
      goalRows += row(escapeHtml(g.title), money(g.saved) + " of " + money(g.target) + " (" + pct + "%)")
    }
    parts.push(table(goalRows))
  }

  parts.push(
    '<p style="margin-top:20px;font-size:12px;color:#9ca3af;">Balances, bills, debts and goals are what you entered in Paycheck Planner. Safe to Spend, the Shield score and dates are projected from those entries, assuming everything is paid as scheduled.</p>'
  )
  parts.push(opts.footer)
  parts.push("</div>")
  return parts.join("")
}
