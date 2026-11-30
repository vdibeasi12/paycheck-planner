// lib/paydayBrief.ts
//
// Nov 30 2026 (Phase 3 of the product audit). What a paycheck has to cover,
// worked out with the SAME pipeline the Safe to Spend page uses
// (computeSafeToSpend -> resolveStartingCash -> withStartingCash, plus the
// per-account split when the user splits bills across checking accounts),
// run as of the day the paycheck lands.
//
// Used by:
//  - app/api/cron/payday-reminder: "Payday is tomorrow" now says what that
//    paycheck has to cover before the next one and what is safe to spend
//    after it lands, instead of only how much is arriving.
//  - app/api/cron/paycheck-risk: a heads-up a few days before a paycheck
//    that cannot cover everything due before the next one.
//
// The numbers are a projection from what the user entered, so every message
// built from this says "projected" -- never stated as a confirmed balance.

import type { SupabaseClient } from "@supabase/supabase-js"
import { computeSafeToSpend, withStartingCash } from "./safeToSpend"
import { computeAccountSplitSafeToSpend } from "./accountSafeToSpend"
import { resolveStartingCash, savingsAccountIdsOf, type CashAccountRow } from "./cashBalance"
import { toISODate } from "./paycheckCycles"

type Row = Record<string, any>

export type PlanInputs = {
  income: Row[]
  bills: Row[]
  debts: Row[]
  goals: Row[]
  cashAccounts: CashAccountRow[]
}

export type PaydayBrief = {
  paydayISO: string
  // Bills and debt payments due from this paycheck until the next one.
  dueBeforeNext: number
  nextPaycheckISO: string | null
  // Projected Safe to Spend once this paycheck lands. For a user who splits
  // bills across checking accounts this is the LOWEST account's figure, so a
  // shortfall in one account is never hidden by room in another.
  safeToSpend: number
  lowestISO: string | null
  isSplit: boolean
  // True when the paycheck cannot cover everything due before the next one.
  shortfall: boolean
  // How much short, as a positive number (0 when not short).
  shortBy: number
}

// The user's plan, loaded the same way lib/financialContext.ts loads it.
// Returns null if any part fails to load, so a message is never built from
// half the data.
export async function loadPlanInputs(db: SupabaseClient<any, any, any>, userId: string): Promise<PlanInputs | null> {
  const [incomeRes, billsRes, debtsRes, goalsRes, cashRes] = await Promise.all([
    db.from("income").select("name, amount, frequency, income_type, next_pay_date, cash_account_id").eq("user_id", userId),
    db
      .from("bills")
      .select("id, name, amount, frequency, due_date, paid_through, bimonthly_parity, cash_account_id")
      .eq("user_id", userId),
    db.from("debts").select("*").eq("user_id", userId),
    db.from("financial_goals").select("id, title, target_amount, current_amount, deadline, status").eq("user_id", userId),
    db.from("cash_accounts").select("id, kind, name, balance, balance_as_of").eq("user_id", userId),
  ])
  if (incomeRes.error || billsRes.error || debtsRes.error || cashRes.error) return null
  return {
    income: (incomeRes.data as Row[]) || [],
    bills: (billsRes.data as Row[]) || [],
    debts: (debtsRes.data as Row[]) || [],
    goals: (goalsRes.data as Row[]) || [],
    cashAccounts: ((cashRes.data as CashAccountRow[]) || []) as CashAccountRow[],
  }
}

export function buildPaydayBrief(inputs: PlanInputs, payday: Date): PaydayBrief | null {
  const { income, bills, debts, goals, cashAccounts } = inputs
  const paydayISO = toISODate(payday)
  const checking = cashAccounts.filter((a) => a.kind === "checking")
  const savingsAccountIds = savingsAccountIdsOf(cashAccounts)

  let pooled = computeSafeToSpend({
    income: income as any,
    bills: bills as any,
    debts: debts as any,
    goals: goals as any,
    today: payday,
  })
  if (!pooled.hasIncome || pooled.missingPayDate || !pooled.nextPaycheckDate) return null
  const startingCash = resolveStartingCash(
    checking,
    { income: income as any, bills: bills as any, debts: debts as any, todayISO: paydayISO, savingsAccountIds },
    pooled.lastPaycheckAmount
  )
  pooled = withStartingCash(pooled, startingCash)

  const split = computeAccountSplitSafeToSpend({
    checkingAccounts: checking,
    income: income as any,
    bills: bills as any,
    debts: debts as any,
    goals: goals as any,
    todayISO: paydayISO,
    today: payday,
    savingsAccountIds,
  })

  let safeToSpend = pooled.safeToSpend
  let lowestISO = pooled.lowestDate
  if (split.isSplit && split.accounts.length > 0) {
    const tightest = split.accounts.reduce((a, b) => (b.cycle.safeToSpend < a.cycle.safeToSpend ? b : a))
    safeToSpend = tightest.cycle.safeToSpend
    lowestISO = tightest.cycle.lowestDate
  }

  // Bills and debt payments dated from this payday up to (not including) the
  // next one, read off the same balance timeline the Safe to Spend page
  // draws. (pooled.billsDue runs to the end of the month, which can reach
  // past the next paycheck, so it is not what "this paycheck covers" means.)
  const nextISO = pooled.nextPaycheckDate as string
  const dueBeforeNext = (pooled.timeline?.events ?? [])
    .filter((e) => (e.kind === "bill" || e.kind === "debt") && e.date >= paydayISO && e.date < nextISO)
    .reduce((sum, e) => sum + Math.abs(e.delta), 0)

  const round = (n: number) => Math.round(n * 100) / 100
  return {
    paydayISO,
    dueBeforeNext: round(dueBeforeNext),
    nextPaycheckISO: pooled.nextPaycheckDate,
    safeToSpend: round(safeToSpend),
    lowestISO,
    isSplit: split.isSplit,
    shortfall: safeToSpend < 0,
    shortBy: safeToSpend < 0 ? round(-safeToSpend) : 0,
  }
}

// "Dec 18" style, for messages.
export function shortDateLabel(iso: string | null): string {
  if (!iso) return ""
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}
