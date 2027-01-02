import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { computePlanResilience, computeAccountSplitPlanResilience } from "@/lib/planResilience"
import { shouldSplitByAccount } from "@/lib/accountSafeToSpend"
import { resolveStartingCash, savingsAccountIdsOf, type CashAccountRow } from "@/lib/cashBalance"
import { toISODate } from "@/lib/paycheckCycles"
import { computeCurrentBreakdown, computeDrift } from "@/lib/planDrift"
import PaycheckShieldView from "@/app/components/PaycheckShieldView"
import type { PlanDriftSummaryProps } from "@/app/components/PlanDriftSummary"

/**
 * "Paycheck Shield" -- stress-tests the paycheck plan lib/planResilience.ts
 * projects from income/bills/debts/goals: which upcoming paycheck has the
 * least cushion, and what would it take to break it. Free-tier by design
 * (a differentiator hook, not a paywalled deep-insight page like Analytics)
 * -- revisit gating once there are paying customers to weigh against.
 *
 * QA fix (Sep 4 2026, Vince): "Dashboard says $3,002.60 safe to spend, so
 * why does Paycheck Shield say I'm in bad shape" -- two real bugs, not one:
 *
 * 1. This page's debts query was missing covered_by_transfer, so a debt
 *    already paid automatically from a linked transfer (a mortgage, a car
 *    loan) got counted AGAIN here as still owed out of the paycheck --
 *    double-subtracting money that already left the account a different
 *    way. Every other page reading debts either selects "*" or explicitly
 *    includes this column; this one just forgot it.
 * 2. Even with that fixed, every projected cycle here was being judged in
 *    total isolation ("does this one paycheck cover its own bills"),
 *    completely blind to the real Checking balance Safe to Spend already
 *    grounds itself in -- so a paycheck that's thin on its own could still
 *    read as "breaks" here even with thousands of real dollars sitting in
 *    the account to cover it. Now this page resolves that same real
 *    starting cash (lib/cashBalance.ts) and feeds it in as the seed for
 *    every cycle's running balance, so "how strong is my plan" and "am I
 *    safe to spend" are answering from the same real money.
 *
 * QA fix (Sep 4 2026, Vince): a third, separate issue surfaced once the above
 * two were fixed -- a debt with a real grace period (a mortgage due the 1st
 * but not actually late until the 16th) has no accurate way to be modeled:
 * covered_by_transfer excludes it entirely (wrong -- he pays it himself, not
 * an automatic sweep), and without it the debt reads as due/overdue the
 * moment day 1 passes even though he has until the 16th. grace_period_days
 * now selected here (see lib/paycheckCycles.ts's itemsDueInWindow) shifts a
 * debt's effective due date to due_date + grace_period_days for every
 * calculation in this file.
 */
export default async function PaycheckShieldPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [incomeRes, billsRes, debtsRes, goalsRes, cashRes, snapshotRes] = await Promise.all([
    supabase.from("income").select("*").eq("user_id", user.id),
    supabase
      .from("bills")
      .select("id, name, amount, due_date, paid_through, frequency, bimonthly_parity, cash_account_id")
      .eq("user_id", user.id),
    supabase
      .from("debts")
      .select("id, name, minimum_payment, due_date, covered_by_transfer, grace_period_days, paid_through, cash_account_id")
      .eq("user_id", user.id),
    supabase.from("financial_goals").select("target_amount, current_amount, deadline, status").eq("user_id", user.id),
    supabase.from("cash_accounts").select("id, kind, name, balance, balance_as_of").eq("user_id", user.id),
    // Jan 2 2027 (audit Phase 3): Plan Drift's "what changed" shows at the
    // top of this page now -- same snapshot /plan-drift reads.
    supabase
      .from("paycheck_plan_snapshots")
      .select("cycle_date, amount, bills_amount, debts_amount, goals_amount, flexible_amount")
      .eq("user_id", user.id)
      .order("cycle_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  const income = incomeRes.data ?? []
  const bills = billsRes.data ?? []
  const debts = debtsRes.data ?? []
  const goals = goalsRes.data ?? []
  const checkingRows = ((cashRes.data ?? []) as CashAccountRow[]).filter((r) => r.kind === "checking")
  // See resolveStartingCash in lib/cashBalance.ts -- savings is emergency
  // money and never part of what a plan is scored against (Sep 11 2026, Vince).
  const savingsAccountIds = savingsAccountIdsOf((cashRes.data ?? []) as CashAccountRow[])

  const todayISO = toISODate(new Date())
  // lastPaycheckAmount fallback doesn't matter here (only used when there's
  // no checking balance on file) -- 0 is fine since this page never shows it.
  const startingCash = resolveStartingCash(checkingRows, { income, bills, debts, todayISO, savingsAccountIds }, 0)

  const result = computePlanResilience({
    income,
    bills,
    debts,
    goals,
    startingCash: startingCash.amount,
  })

  // CRITICAL FIX (Sep 9 2026, Vince, live screenshot): "Paycheck Shield is
  // still calculating 100% and that's incorrect" -- same evidence-gated
  // per-account split as Safe to Spend/This Month/Extra Debt Payment (see
  // lib/accountSafeToSpend.ts). When it activates, the pooled `result`
  // above is still computed (kept as a fallback/reference) but the page
  // renders the per-account breakdown instead, so a real shortfall isolated
  // to one account can't be averaged away by a healthier one.
  const split = shouldSplitByAccount(checkingRows, income, bills, debts)
    ? computeAccountSplitPlanResilience({
        checkingAccounts: checkingRows,
        income,
        bills,
        debts,
        goals,
        todayISO,
      })
    : null

  // Same recompute /plan-drift does. Only shown when both sides exist.
  let drift: PlanDriftSummaryProps | null = null
  const snap = snapshotRes.data
  if (snap) {
    const planned = {
      cycleDate: snap.cycle_date,
      amount: Number(snap.amount) || 0,
      billsAmount: Number(snap.bills_amount) || 0,
      debtsAmount: Number(snap.debts_amount) || 0,
      goalsAmount: Number(snap.goals_amount) || 0,
      flexibleAmount: Number(snap.flexible_amount) || 0,
    }
    const current = computeCurrentBreakdown(snap.cycle_date, { income, bills, debts, goals })
    if (current) drift = { planned, current, drift: computeDrift(planned, current) }
  }

  return (
    <PaycheckShieldView
      drift={drift}
      result={result}
      bills={bills}
      debts={debts}
      income={income}
      accountSections={split?.isSplit ? split.accounts : undefined}
      overallStrengthScore={split?.isSplit ? split.overallStrengthScore : undefined}
    />
  )
}
