// lib/financialContext.ts
//
// Nov 30 2026 (Vince: "I want to make sure the Paycheck Planner is like
// having an accountant and CFO in your pocket").
//
// The AI chat used to get nothing but a generic "you are a finance
// assistant" instruction and whatever the user typed. Asked "can I afford a
// $400 car repair Friday?" it could only give general advice, because it had
// never seen the user's balance, bills, paychecks or debts.
//
// This file builds a plain-text "client file" the chat can answer from. The
// rule that matters most: NOTHING HERE IS A NEW CALCULATION. Every figure
// comes from the same engines the app's own pages use -- Safe to Spend
// (lib/safeToSpend.ts + lib/cashBalance.ts), the per-account split
// (lib/accountSafeToSpend.ts), the monthly rollup (lib/monthlySafeToSpend.ts),
// extra-to-debt (lib/debtPayoffSafety.ts, lib/monthlyDebtCapacity.ts) and the
// payoff simulator (lib/payoffSimulate.ts). So the assistant can never quote
// a number that disagrees with the screen the user is looking at.
//
// buildFinancialFile() is pure (no database, no clock unless you pass one),
// so it is tested directly with fixtures -- see
// lib/__tests__/financialContext.test.ts. loadFinancialFile() is the thin
// database wrapper the chat route calls.

import type { SupabaseClient } from "@supabase/supabase-js"
import { computeSafeToSpend, withStartingCash, type SafeToSpendResult } from "@/lib/safeToSpend"
import { computeMonthlySafeToSpend } from "@/lib/monthlySafeToSpend"
import { computeDebtPayoffAffordability } from "@/lib/debtPayoffSafety"
import { computeMonthlyDebtCapacity } from "@/lib/monthlyDebtCapacity"
import { computeAccountSplitSafeToSpend } from "@/lib/accountSafeToSpend"
import { resolveStartingCash, savingsAccountIdsOf, type CashAccountRow } from "@/lib/cashBalance"
import { excludeTransferCoveredDebts, toISODate } from "@/lib/paycheckCycles"
import { payScheduleLabel } from "@/lib/schedule"
import { simulate, monthLabel, strategiesTie, type Debt } from "@/lib/payoffSimulate"
import { newLoadTracker, rowsOrFail, didAnyLoadFail } from "@/lib/dataLoad"
import { computePlanResilience, computeAccountSplitPlanResilience, nearestWeakCycle, type PlanResilienceResult } from "@/lib/planResilience"
import { computeCurrentBreakdown, computeDrift, type PlanBreakdown } from "@/lib/planDrift"
import { buildPaycheckSnapshot } from "@/lib/paycheckSnapshot"

// How far ahead the "coming up" list looks, and how many lines it may use.
// Keeps the file small enough to send with every message.
const LOOKAHEAD_DAYS = 30
const MAX_EVENTS = 40
const MAX_LIST = 25

type Row = Record<string, any>

export type FinancialFileInput = {
  today: Date
  currency: string
  income: Row[]
  bills: Row[]
  debts: Row[]
  goals: Row[]
  cashAccounts: CashAccountRow[]
  // Phase 4 (Nov 30 2026): the frozen "original plan" for the most recent
  // paycheck (paycheck_plan_snapshots, written by the payday job), so the
  // file can show Plan Drift exactly as the Plan Drift page does. Optional:
  // no snapshot yet = no drift section.
  latestPlanSnapshot?: PlanBreakdown | null
}

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function moneyFormatter(currency: string): (n: number) => string {
  let fmt: Intl.NumberFormat
  try {
    fmt = new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 })
  } catch {
    fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  return (n: number) => fmt.format(Math.round(n * 100) / 100)
}

function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number)
  return toISODate(new Date(y, m - 1, d + days))
}

function weekday(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short" })
}

function dueDay(v: unknown): string {
  const n = Number(v)
  return Number.isFinite(n) && n >= 1 && n <= 31 ? `due day ${n}` : "no due day set"
}

function upcomingLines(
  result: SafeToSpendResult,
  todayISO: string,
  money: (n: number) => string
): string[] {
  const events = result.timeline?.events ?? []
  const until = addDaysISO(todayISO, LOOKAHEAD_DAYS)
  const within = events.filter((e) => e.date <= until)
  const lines = within.slice(0, MAX_EVENTS).map((e) => {
    const sign = e.delta >= 0 ? "+" : "-"
    const label = e.pastDue ? `${e.kind}, past due` : e.kind
    return `- ${e.date} (${weekday(e.date)}) ${e.name} [${label}] ${sign}${money(Math.abs(e.delta))} -> balance ${money(e.balanceAfter)}`
  })
  if (within.length > MAX_EVENTS) lines.push(`- ...and ${within.length - MAX_EVENTS} more in the next ${LOOKAHEAD_DAYS} days`)
  if (lines.length === 0) lines.push(`- Nothing scheduled in the next ${LOOKAHEAD_DAYS} days.`)
  return lines
}

function safeToSpendLines(result: SafeToSpendResult, money: (n: number) => string): string[] {
  const out: string[] = []
  out.push(`- Safe to spend right now: ${money(result.safeToSpend)}`)
  out.push(
    result.lowestDate
      ? `- Tightest day ahead: ${result.lowestDate} (${weekday(result.lowestDate)}), when the balance is projected to bottom out at that amount`
      : "- Tightest day ahead: today -- nothing scheduled pushes the balance lower than it is now"
  )
  const nextPay = (result.timeline?.events ?? []).find((e) => e.kind === "income")
  if (nextPay) out.push(`- Next paycheck: ${nextPay.date} (${weekday(nextPay.date)}), ${money(nextPay.delta)} (${nextPay.name})`)
  else if (result.nextPaycheckDate) out.push(`- Next paycheck: ${result.nextPaycheckDate}`)
  out.push(
    result.startingCashSource === "checking"
      ? `- Built from the checking balance the user entered${result.startingCashAsOf ? ` (as of ${result.startingCashAsOf})` : ""}, carried forward to today using their scheduled paychecks, bills and debts`
      : "- No checking balance entered, so this is estimated from the last paycheck rather than a real balance -- less reliable"
  )
  return out
}

function verdictWord(v: string): string {
  return v === "breaks" ? "would come up short" : v === "tight" ? "would get tight" : "is covered"
}

// Paycheck Shield, read off the SAME result the Paycheck Shield page renders
// (computePlanResilience with the real starting cash). One account's lines.
function shieldLines(result: PlanResilienceResult, money: (n: number) => string): string[] {
  if (!result.hasPlan) return ["- No projected paychecks yet, so there is nothing to stress test."]
  const out: string[] = []
  out.push(`- Plan strength score: ${result.strengthScore} out of 100 (starts at 100; -15 for each test that makes a projected paycheck come up short, -5 for each that only makes one tight)`)
  const breaks = result.scenarioResults.filter((r) => r.worstVerdict === "breaks").map((r) => r.scenario.label)
  const tight = result.scenarioResults.filter((r) => r.worstVerdict === "tight").map((r) => r.scenario.label)
  const ok = result.scenarioResults.filter((r) => r.worstVerdict === "survives").map((r) => r.scenario.label)
  if (breaks.length) out.push(`- A paycheck would come up short with: ${breaks.join("; ")}`)
  if (tight.length) out.push(`- A paycheck would get tight (under 20% cushion) with: ${tight.join("; ")}`)
  if (ok.length) out.push(`- Covered even with: ${ok.join("; ")}`)
  const weak = nearestWeakCycle(result.cycles)
  if (weak) {
    out.push(
      `- Soonest paycheck at risk with no surprises at all: ${weak.cycle.date} (${weekday(weak.cycle.date)}), which ${verdictWord(weak.level)} -- projected balance after its bills ${money(weak.cycle.runningBalance)}`
    )
  } else {
    const first = result.cycles[0]?.date
    out.push(
      `- Every projected paycheck${first ? ` from ${first} on` : ""}, for the next 3 months, covers its bills and debt payments with room to spare (before any surprise).`
    )
  }
  return out
}

export function buildFinancialFile(input: FinancialFileInput): string {
  const { today, income, bills, debts, goals, cashAccounts } = input
  const todayISO = toISODate(today)
  const money = moneyFormatter(input.currency || "USD")
  const L: string[] = []

  L.push(
    `CLIENT FILE -- built by Paycheck Planner from the user's own entries. Today is ${todayISO} (${weekday(todayISO)}). All amounts in ${input.currency || "USD"}.`
  )
  // Phase 4 (Nov 30 2026): every section says whether its figures are what
  // the user typed in or what the app worked out from those entries, so the
  // assistant never presents a projection as a confirmed balance.
  L.push(
    "Each section is tagged [ENTERED] (exactly what the user typed into the app) or [PROJECTED] (worked out by the app's own calculations from those entries, assuming everything is paid as scheduled). Nothing here is read from a bank: no figure is a confirmed bank balance."
  )

  // ---- accounts --------------------------------------------------------
  const checking = cashAccounts.filter((a) => a.kind === "checking")
  const savings = cashAccounts.filter((a) => a.kind === "savings")
  L.push("", "ACCOUNTS [ENTERED] (balances as the user typed them, with the date they entered each)")
  if (cashAccounts.length === 0) L.push("- No bank balances entered yet.")
  for (const a of checking) L.push(`- Checking "${a.name}": ${money(num(a.balance))} as of ${a.balance_as_of}`)
  for (const a of savings)
    L.push(`- Savings "${a.name}": ${money(num(a.balance))} as of ${a.balance_as_of} -- emergency money; the app never counts savings as spendable`)

  // ---- safe to spend (same pipeline as app/safe-to-spend/page.tsx) -----
  const savingsAccountIds = savingsAccountIdsOf(cashAccounts)
  let pooled = computeSafeToSpend({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today })
  const startingCash = resolveStartingCash(
    checking,
    { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds },
    pooled.lastPaycheckAmount
  )
  pooled = withStartingCash(pooled, startingCash)

  const split = computeAccountSplitSafeToSpend({
    checkingAccounts: checking,
    income: income as any,
    bills: bills as any,
    debts: debts as any,
    goals: goals as any,
    todayISO,
    today,
    savingsAccountIds,
  })

  const spendableDebts = excludeTransferCoveredDebts(debts as any[], income as any)
  const affordability = computeDebtPayoffAffordability({
    startingCash: startingCash.amount,
    startingCashAsOf: startingCash.effectiveAsOf ?? startingCash.asOf,
    income: income as any,
    bills: bills as any,
    debts: spendableDebts.map((d: Row) => ({
      minimum_payment: d.minimum_payment,
      due_date: d.due_date,
      grace_period_days: d.grace_period_days,
      paid_through: d.paid_through,
    })) as any,
    goals: [],
    today,
  })
  const monthlyCapacity = computeMonthlyDebtCapacity({
    startingCash: startingCash.amount,
    startingCashAsOf: startingCash.effectiveAsOf ?? startingCash.asOf,
    income: income as any,
    bills: bills as any,
    debts: debts as any,
    today,
  })

  L.push("", "SAFE TO SPEND [PROJECTED] -- the app's headline number: the lowest the checking balance is projected to fall before more money arrives, after every scheduled bill and debt payment. Spending more than this today would make a scheduled payment come up short.")
  if (!pooled.hasIncome) {
    L.push("- Cannot be calculated yet: no income has been entered.")
  } else if (pooled.missingPayDate) {
    L.push("- Cannot be calculated yet: income is entered but has no next pay date.")
  } else if (split.isSplit) {
    L.push("- The user splits money across checking accounts, so each account has its own number. Money reserved in one account is never counted as available in another.")
    for (const acct of split.accounts) {
      L.push(``, `Account "${acct.account.name}":`)
      L.push(...safeToSpendLines(acct.cycle, money))
      L.push(`- Safe one-time extra payment toward debt today: ${money(Math.max(0, acct.affordability.maxSafeToPayoff))}`)
      L.push(`- Safe extra toward debt every month: ${money(acct.monthlyDebtCapacity.monthlyExtra)}`)
      L.push(`Coming up in the next ${LOOKAHEAD_DAYS} days for "${acct.account.name}":`)
      L.push(...upcomingLines(acct.cycle, todayISO, money))
    }
    if (split.unassignedBillsTotal > 0 || split.unassignedDebtsTotal > 0) {
      L.push(
        `- Not tied to any account (so in neither account's number): bills ${money(split.unassignedBillsTotal)}, debts ${money(split.unassignedDebtsTotal)}. The user can assign an account to each in Bills & Debts.`
      )
    }
  } else {
    L.push(...safeToSpendLines(pooled, money))
    // Phase 4: the dashboard's first-screen sentence (lib/paycheckSnapshot.ts)
    // -- on hand + coming in - going out = safe to spend -- shown only when its
    // parts reproduce the headline to the cent, the same rule the card uses.
    const snap = buildPaycheckSnapshot(pooled)
    if (snap && snap.reconciles) {
      L.push(
        `- How that number is built (same as the dashboard): ${money(snap.onHand)} ${
          snap.onHandSource === "checking" ? "in checking" : "estimated on hand"
        } + ${money(snap.incoming)} in pay arriving - ${money(snap.billsOut)} bills - ${money(snap.debtsOut)} debt payments${
          snap.transfersOut > 0 ? ` - ${money(snap.transfersOut)} automatic transfers` : ""
        } up to the tightest day = ${money(snap.safeToSpend)}`
      )
    }
    L.push(`- Safe one-time extra payment toward debt today: ${money(Math.max(0, affordability.maxSafeToPayoff))}`)
    L.push(
      `- Safe extra toward debt every month: ${money(monthlyCapacity.monthlyExtra)}${
        monthlyCapacity.bindingConstraint === "cushion" && monthlyCapacity.bindingDate
          ? ` (limited by a thin balance around ${monthlyCapacity.bindingDate}, not by income)`
          : ""
      }`
    )
    L.push("", `COMING UP IN THE NEXT ${LOOKAHEAD_DAYS} DAYS [PROJECTED] (in date order, with the projected checking balance after each)`)
    L.push(...upcomingLines(pooled, todayISO, money))
  }

  // ---- paycheck shield (same inputs as app/paycheck-shield/page.tsx) -----
  if (pooled.hasIncome && !pooled.missingPayDate) {
    // The Shield page seeds its projection with the real checking balance and
    // a 0 fallback when none is entered (it never shows the fallback), so do
    // exactly the same here or the score could disagree with that page.
    const shieldCash = resolveStartingCash(
      checking,
      { income: income as any, bills: bills as any, debts: debts as any, todayISO, savingsAccountIds },
      0
    )
    L.push(
      "",
      "PAYCHECK SHIELD [PROJECTED] -- same stress test as the Paycheck Shield page: each surprise is applied to one projected paycheck at a time over the next 3 months, on top of the real starting balance. It covers paychecks from the next one on; for the days before the next paycheck, SAFE TO SPEND is the answer."
    )
    const shieldSplit = computeAccountSplitPlanResilience({
      checkingAccounts: checking,
      income: income as any,
      bills: bills as any,
      debts: debts as any,
      goals: goals as any,
      todayISO,
      today,
    })
    if (shieldSplit.isSplit) {
      L.push(`- Overall score is the weakest account's: ${shieldSplit.overallStrengthScore} out of 100${shieldSplit.weakestAccount ? ` ("${shieldSplit.weakestAccount.account.name}")` : ""}`)
      for (const acct of shieldSplit.accounts) {
        L.push(`Account "${acct.account.name}":`)
        L.push(...shieldLines(acct.result, money))
      }
    } else {
      const shield = computePlanResilience({
        income: income as any,
        bills: bills as any,
        debts: debts as any,
        goals: goals as any,
        today,
        startingCash: shieldCash.amount,
      })
      L.push(...shieldLines(shield, money))
    }
  }

  // ---- plan drift (same as app/plan-drift/page.tsx) ----------------------
  const planned = input.latestPlanSnapshot
  if (planned) {
    const current = computeCurrentBreakdown(planned.cycleDate, {
      income: income as any,
      bills: bills as any,
      debts: debts as any,
      goals: goals as any,
    })
    L.push(
      "",
      `PLAN DRIFT [PROJECTED] -- how the plan for the ${planned.cycleDate} paycheck has moved since that paycheck arrived (the plan was saved that day; "now" re-runs it with today's bills, debts and goals)`
    )
    if (!current) {
      L.push("- That paycheck no longer appears in the plan (its income was changed or removed), so drift cannot be measured.")
    } else {
      const drift = computeDrift(planned, current)
      const row = (label: string, a: number, b: number) => {
        const d = b - a
        return `- ${label}: planned ${money(a)}, now ${money(b)}${Math.abs(d) < 0.01 ? " (no change)" : ` (${d > 0 ? "+" : "-"}${money(Math.abs(d))})`}`
      }
      L.push(row("Bills", planned.billsAmount, current.billsAmount))
      L.push(row("Debt payments", planned.debtsAmount, current.debtsAmount))
      L.push(row("Savings goals", planned.goalsAmount, current.goalsAmount))
      L.push(row("Left flexible", planned.flexibleAmount, current.flexibleAmount))
      L.push(
        drift.biggestShift
          ? `- Biggest change: ${drift.biggestShift.category} (${drift.biggestShift.delta > 0 ? "up" : "down"} ${money(Math.abs(drift.biggestShift.delta))})`
          : "- The plan has not moved since that paycheck arrived."
      )
    }
  }

  // ---- typical month ---------------------------------------------------
  const monthly = computeMonthlySafeToSpend({ income: income as any, bills: bills as any, debts: debts as any, goals: goals as any, today })
  L.push("", "A TYPICAL MONTH [PROJECTED] (all income, bills and minimum debt payments converted to a monthly amount)")
  L.push(`- Income: ${money(monthly.monthlyIncome)}`)
  L.push(`- Bills: ${money(monthly.monthlyBills)}`)
  L.push(`- Minimum debt payments: ${money(monthly.monthlyDebtPayments)}`)
  L.push(
    `- Left after those commitments: ${money(monthly.financiallyFreeMoney)}${
      monthly.financiallyFreeMoney < 0 ? " -- NEGATIVE: commitments are larger than income" : ""
    } (this is before groceries, gas and other day-to-day spending, which the app does not track)`
  )

  // ---- debts + payoff --------------------------------------------------
  const owed = debts.filter((d) => num(d.balance) > 0)
  const totalDebt = owed.reduce((s, d) => s + num(d.balance), 0)
  const totalMin = owed.reduce((s, d) => s + num(d.minimum_payment), 0)
  L.push("", `DEBTS [ENTERED] (${owed.length}, total owed ${money(totalDebt)}, minimums ${money(totalMin)} per month)`)
  if (owed.length === 0) L.push("- No debts entered.")
  for (const d of owed.slice(0, MAX_LIST)) {
    const apr = num(d.interest_rate)
    L.push(
      `- ${d.name || "Debt"}${d.debt_type ? ` (${String(d.debt_type).replace(/_/g, " ")})` : ""}: balance ${money(num(d.balance))}, APR ${apr.toFixed(2)}%, minimum ${money(num(d.minimum_payment))}, ${dueDay(d.due_date)}`
    )
  }
  if (owed.length > MAX_LIST) L.push(`- ...and ${owed.length - MAX_LIST} more`)

  if (owed.length > 0) {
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
    const ava = simulate(active, "avalanche", 0, start, "rate")
    const snow = simulate(active, "snowball", 0, start, "rate")
    L.push("PAYOFF [PROJECTED] (same simulator as the Payoff Plan page; avalanche = highest interest rate first, snowball = smallest balance first)")
    if (ava.nonAmortizing || ava.capped) {
      L.push("- At current minimum payments at least one debt never gets paid off: its payment does not cover its interest.")
    } else {
      L.push(`- Minimum payments only, avalanche: debt-free ${monthLabel(start, ava.months - 1)}, total interest ${money(ava.totalInterest)}`)
      if (strategiesTie(active, "rate")) {
        L.push("- Snowball gives the identical result for these debts (same payoff order).")
      } else {
        L.push(`- Minimum payments only, snowball: debt-free ${monthLabel(start, snow.months - 1)}, total interest ${money(snow.totalInterest)}`)
      }
      const extra = split.isSplit
        ? split.accounts.reduce((s, a) => s + a.monthlyDebtCapacity.monthlyExtra, 0)
        : monthlyCapacity.monthlyExtra
      if (extra >= 1) {
        const withExtra = simulate(active, "avalanche", extra, start, "rate")
        if (!withExtra.nonAmortizing && !withExtra.capped) {
          L.push(
            `- Adding the safe monthly extra of ${money(extra)} (avalanche): debt-free ${monthLabel(start, withExtra.months - 1)}, total interest ${money(withExtra.totalInterest)} -- saves ${money(Math.max(0, ava.totalInterest - withExtra.totalInterest))} in interest`
          )
        }
      }
    }
  }

  // ---- bills -----------------------------------------------------------
  L.push("", `BILLS [ENTERED] (${bills.length})`)
  if (bills.length === 0) L.push("- No bills entered.")
  for (const b of bills.slice(0, MAX_LIST)) {
    L.push(`- ${b.name || "Bill"}: ${money(num(b.amount))} ${b.frequency || "monthly"}, ${dueDay(b.due_date)}${b.paid_through ? `, marked paid through ${b.paid_through}` : ""}`)
  }
  if (bills.length > MAX_LIST) L.push(`- ...and ${bills.length - MAX_LIST} more`)

  // ---- income ----------------------------------------------------------
  const realIncome = income.filter((i) => i.income_type !== "transfer")
  L.push("", `INCOME [ENTERED] (${realIncome.length})`)
  if (realIncome.length === 0) L.push("- No income entered.")
  for (const i of realIncome.slice(0, MAX_LIST)) {
    L.push(`- ${i.name || "Income"}: ${money(num(i.amount))} ${payScheduleLabel(i.frequency, i.next_pay_date, i.second_pay_day)}${i.next_pay_date ? `, next pay date ${i.next_pay_date}` : ", no next pay date set"}`)
  }
  const transfers = income.filter((i) => i.income_type === "transfer")
  for (const t of transfers.slice(0, MAX_LIST)) {
    L.push(`- Automatic transfer "${t.name || "Transfer"}": ${money(num(t.amount))} ${t.frequency || ""} (moves the user's own money between accounts; not income)`)
  }

  // ---- goals -----------------------------------------------------------
  const activeGoals = goals.filter((g) => g.status !== "completed")
  L.push("", `SAVINGS GOALS [ENTERED] (${activeGoals.length})`)
  if (activeGoals.length === 0) L.push("- No goals set.")
  for (const g of activeGoals.slice(0, MAX_LIST)) {
    L.push(`- ${g.title || "Goal"}: ${money(num(g.current_amount))} saved of ${money(num(g.target_amount))}${g.deadline ? `, target date ${g.deadline}` : ""}`)
  }

  // ---- what the app does not know --------------------------------------
  const gaps: string[] = []
  if (checking.length === 0) gaps.push("No checking balance entered -- Safe to Spend is an estimate until one is added (Safe to Spend page).")
  if (realIncome.length === 0) gaps.push("No income entered (Income page).")
  if (bills.length === 0) gaps.push("No bills entered (Bills & Debts page).")
  gaps.push("The app does not see card transactions or day-to-day spending -- only what is listed above.")
  L.push("", "WHAT THE APP DOES NOT KNOW")
  for (const g of gaps) L.push(`- ${g}`)

  return L.join("\n")
}

// Loads the user's rows (RLS-scoped through their own session) and builds the
// file. Returns null if any money-relevant query fails -- the chat then says
// it cannot see the numbers right now instead of answering from a partial,
// misleading picture (same rule as lib/dataLoad.ts).
export async function loadFinancialFile(
  supabase: SupabaseClient,
  userId: string,
  today: Date = new Date()
): Promise<string | null> {
  const [profileRes, incomeRes, billsRes, debtsRes, goalsRes, cashRes, snapshotRes] = await Promise.all([
    supabase.from("profiles").select("display_currency").eq("id", userId).maybeSingle(),
    supabase
      .from("income")
      // Jan 2 2027: "*" so second_pay_day (twice-a-month pay) comes along
      // whenever the column exists, without breaking if it does not yet.
      .select("*")
      .eq("user_id", userId),
    supabase
      .from("bills")
      .select("id, name, amount, frequency, due_date, paid_through, bimonthly_parity, cash_account_id")
      .eq("user_id", userId),
    supabase.from("debts").select("*").eq("user_id", userId),
    supabase
      .from("financial_goals")
      .select("id, title, target_amount, current_amount, deadline, status")
      .eq("user_id", userId),
    supabase.from("cash_accounts").select("id, kind, name, balance, balance_as_of").eq("user_id", userId),
    supabase
      .from("paycheck_plan_snapshots")
      .select("cycle_date, amount, bills_amount, debts_amount, goals_amount, flexible_amount")
      .eq("user_id", userId)
      .order("cycle_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  const load = newLoadTracker()
  const income = rowsOrFail<Row>(load, "income", incomeRes as any)
  const bills = rowsOrFail<Row>(load, "bills", billsRes as any)
  const debts = rowsOrFail<Row>(load, "debts", debtsRes as any)
  const cashAccounts = rowsOrFail(load, "account balances", cashRes as any) as CashAccountRow[]
  if (didAnyLoadFail(load)) return null

  const goals = Array.isArray(goalsRes.data) ? goalsRes.data : []
  const currency = (profileRes.data as any)?.display_currency || "USD"

  // Plan Drift is extra detail, not a money figure the answer depends on: if
  // the snapshot can't be read, the file just leaves that section out.
  const snap = (snapshotRes as any)?.error ? null : ((snapshotRes as any)?.data as Row | null)
  const latestPlanSnapshot: PlanBreakdown | null = snap
    ? {
        cycleDate: String(snap.cycle_date),
        amount: num(snap.amount),
        billsAmount: num(snap.bills_amount),
        debtsAmount: num(snap.debts_amount),
        goalsAmount: num(snap.goals_amount),
        flexibleAmount: num(snap.flexible_amount),
      }
    : null

  return buildFinancialFile({ today, currency, income, bills, debts, goals, cashAccounts, latestPlanSnapshot })
}
