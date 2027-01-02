import { after } from "next/server"
import { trackOnce } from "@/lib/track"
import { FIRST_SAFE_TO_SPEND_VIEWED } from "@/lib/activationEvents"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { PiggyBank } from "lucide-react"

import PaycheckCountdown from "@/app/components/PaycheckCountdown"
import MonthlySafeToSpendCard from "@/app/components/MonthlySafeToSpendCard"
import ExtraDebtPaymentCard from "@/app/components/ExtraDebtPaymentCard"
import MonthlyDebtCapacityCard from "@/app/components/MonthlyDebtCapacityCard"
import SimpleSafeToSpendCard from "@/app/components/SimpleSafeToSpendCard"
import SafeToSpendModeSwitch from "@/app/components/SafeToSpendModeSwitch"
import DataLoadError from "@/app/components/DataLoadError"
import { newLoadTracker, rowsOrFail, didAnyLoadFail } from "@/lib/dataLoad"
import { computeSafeToSpend, withStartingCash } from "@/lib/safeToSpend"
import { computeMonthlySafeToSpend } from "@/lib/monthlySafeToSpend"
import { computeMonthlyDebtCapacity } from "@/lib/monthlyDebtCapacity"
import { computeDebtPayoffAffordability } from "@/lib/debtPayoffSafety"
import {
  classifyItemsAroundCycle,
  excludeTransferCoveredDebts,
  projectPaycheckCycles,
  toISODate,
} from "@/lib/paycheckCycles"
import { resolveStartingCash, savingsAccountIdsOf, projectAllAccountBalances, type CashAccountRow } from "@/lib/cashBalance"
import { computeAccountSplitSafeToSpend } from "@/lib/accountSafeToSpend"
import { nearestWeakCycle, buildUpcomingForecast } from "@/lib/planResilience"
import { findUncountedItems } from "@/lib/uncountedItems"
import UncountedItemsNotice from "@/app/components/UncountedItemsNotice"
import CashBalanceEditor from "@/app/components/CashBalanceEditor"
import PlanRiskBanner from "@/app/components/PlanRiskBanner"

// app/safe-to-spend/page.tsx
// Sep 9 2026, Vince: "create a new section for safe to spend so it's not
// buried in several different places... calculate your monthly finances...
// so you know what you have to spend, not paycheck to paycheck." This is
// that consolidated page -- the one canonical place for both:
//   1. "This paycheck cycle" -- the existing, frozen lib/safeToSpend.ts
//      engine (Dashboard/Survival Mode), kept exactly as-is; it answers a
//      real, different question ("is this cycle covered") from the one below.
//   2. "This month" / "Extra debt payment" -- the new monthly rollup
//      (lib/monthlySafeToSpend.ts) plus the existing "Can I pay this off?"
//      engine (lib/debtPayoffSafety.ts), both built on the same shared
//      primitives so none of the three numbers on this page can quietly
//      disagree with each other or with what's shown elsewhere in the app.
//
// Data-fetching below is deliberately identical to app/dashboard/page.tsx's
// Safe-to-Spend section (same tables, same columns, same
// resolveStartingCash call) -- this page and the Dashboard must never read
// a different starting balance for the same user.
export default async function SafeToSpendPage({
  searchParams,
}: {
  searchParams?: Promise<{ from?: string }>
}) {
  // Jan 2 2027 (audit Phase 2): setup finishes here with ?from=setup, and the
  // first visit explains the number in three lines.
  const fromSetup = (await searchParams)?.from === "setup"
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  // Every query below feeds a dollar figure, so a failure is tracked rather
  // than silently becoming an empty list -- see lib/dataLoad.ts. An empty
  // bills/debts list does not render as zero, it renders as a LARGER Safe to
  // Spend, which is the one direction this page must never be wrong in.
  const load = newLoadTracker()

  // Nov 29 2026 (speed): the five reads below used to run one after another.
  // None depends on another, so they go out together now; each result is
  // still checked exactly as before.
  const [incomeRes, billsRes, debtsRes, goalsRes, cashRes] = await Promise.all([
    supabase
      .from("income")
      // Jan 2 2027: "*" so second_pay_day (twice-a-month pay) comes along
      // whenever the column exists, without breaking if it does not yet.
      .select("*")
      .eq("user_id", user.id),
    supabase
      .from("bills")
      .select("id, name, amount, frequency, due_date, paid_through, bimonthly_parity, cash_account_id")
      .eq("user_id", user.id),
    supabase.from("debts").select("*").eq("user_id", user.id),
    supabase
      .from("financial_goals")
      .select("id, title, target_amount, current_amount, deadline, status")
      .eq("user_id", user.id),
    supabase
      .from("cash_accounts")
      .select("id, kind, name, balance, balance_as_of")
      .eq("user_id", user.id),
  ])

  const income = rowsOrFail(load, "income", incomeRes)
  const bills = rowsOrFail(load, "bills", billsRes)
  const debts = rowsOrFail(load, "debts", debtsRes)

  const { data: goalsData } = goalsRes
  const goals = Array.isArray(goalsData) ? goalsData : []

  const todayISO = toISODate(new Date())
  const cashRows = rowsOrFail(load, "account balances", cashRes) as CashAccountRow[]

  if (didAnyLoadFail(load)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-4 flex items-center gap-2.5">
          <PiggyBank size={24} className="text-emerald-400" />
          <h1 className="text-2xl font-bold text-primary">Safe to Spend</h1>
        </div>
        <DataLoadError missing={load.failed} />
      </div>
    )
  }
  const checkingRows = cashRows.filter((r) => r.kind === "checking")
  // Sep 11 2026, Vince: "stop counting the savings in Chime, that is for
  // emergency money only... it's not to be used to pay bills or debt."
  // Anything linked to a savings account is kept out of every spendable
  // figure -- see resolveStartingCash in lib/cashBalance.ts.
  const savingsAccountIds = savingsAccountIdsOf(cashRows)

  // 1. Safe to Spend -- real balance minus everything due through the end of
  // this calendar month (see lib/safeToSpend.ts's Sep 9 2026 fix).
  let safeToSpendResult = computeSafeToSpend({ income, bills, debts, goals })
  const startingCash = resolveStartingCash(
    checkingRows,
    { income, bills, debts, todayISO, savingsAccountIds },
    safeToSpendResult.lastPaycheckAmount
  )
  safeToSpendResult = withStartingCash(safeToSpendResult, startingCash)

  // Jan 2 2027 (audit Phase 4): the first time this user sees a real Safe to
  // Spend number (income with a pay date on file). Runs after the response.
  if (safeToSpendResult.hasIncome && !safeToSpendResult.missingPayDate) {
    const uid = user.id
    after(() => trackOnce(FIRST_SAFE_TO_SPEND_VIEWED, uid, { page: "safe_to_spend" }))
  }

  const spendableDebts = excludeTransferCoveredDebts(debts, income)
  const spendableDebtIds = new Set(spendableDebts.map((d) => d.id))
  const coveredDebts = debts
    .filter((d) => d.covered_by_transfer && !spendableDebtIds.has(d.id))
    .map((d) => ({ name: d.name, amount: Number(d.minimum_payment) || 0 }))

  // Jan 2 2027 (audit Phase 1): anything the number left out for having no
  // due day, named next to the number -- same rows the engine skips.
  const uncounted = findUncountedItems({ bills, debts: spendableDebts })

  // Jan 2 2027 (audit Phase 1): Survival Mode is folded into this page. Its
  // risk banner, its "then what" lookahead and its balance editor come with
  // it, computed exactly as app/survival-mode/page.tsx computed them (same
  // cycles, same starting cash), so nothing it showed is lost.
  const cycles = projectPaycheckCycles({ income, bills, debts, goals, startingCash: startingCash.amount })
  const risk = nearestWeakCycle(cycles)
  const lookahead = buildUpcomingForecast(
    cycles.slice(1, 4),
    bills,
    spendableDebts.map((d) => ({ ...d, amount: d.minimum_payment }))
  )
  const projectedBalances = projectAllAccountBalances(cashRows, { income, bills, debts, todayISO })
  const accountsWithProjection = cashRows.map((a) => ({
    ...a,
    projectedBalance: projectedBalances.get(a.id) ?? Number(a.balance),
  }))

  let classifiedBills: ReturnType<typeof classifyItemsAroundCycle<typeof bills[number]>> = []
  let classifiedDebts: ReturnType<typeof classifyItemsAroundCycle<typeof debts[number]>> = []
  if (safeToSpendResult.windowEndDate) {
    classifiedBills = classifyItemsAroundCycle(bills, todayISO, safeToSpendResult.windowEndDate, safeToSpendResult.lastPaycheckDate)
    classifiedDebts = classifyItemsAroundCycle(
      spendableDebts.map((d) => ({ ...d, amount: d.minimum_payment })),
      todayISO,
      safeToSpendResult.windowEndDate,
      safeToSpendResult.lastPaycheckDate,
      { extendForNextOccurrence: true }
    )
  }

  // 2. This month -- income-based rollup (Sep 9 2026, Vince: compared this
  // against Voya's public budget calculator and asked for the arithmetic to
  // match it -- monthlyIncome minus committed money, not currentBalance,
  // so the number stays steady no matter what day of the month it's checked;
  // see lib/monthlySafeToSpend.ts for the full writeup).
  const monthlyResult = computeMonthlySafeToSpend({
    income,
    bills,
    debts,
    goals,
  })

  // 3. Extra debt payment -- same call convention as the existing "Can I pay
  // this off?" widget on Bills & Debts (app/components/DebtPayoffAffordability.tsx):
  // transfer-covered debts excluded first, goals passed as [] (matches that
  // widget's own established behavior -- not a new decision made here, see
  // that file). Kept identical on purpose so this card is never a fourth,
  // subtly-different number.
  const payoffCandidates = excludeTransferCoveredDebts(debts, income).map((d) => ({
    minimum_payment: d.minimum_payment,
    due_date: d.due_date,
    grace_period_days: d.grace_period_days,
    paid_through: d.paid_through,
  }))
  const affordability = computeDebtPayoffAffordability({
    startingCash: startingCash.amount,
    startingCashAsOf: startingCash.effectiveAsOf ?? startingCash.asOf,
    income,
    bills,
    debts: payoffCandidates,
    goals: [],
  })

  // Sep 10 2026, Vince: "show what you can safely pay extra towards debt per
  // month basis." The recurring counterpart to affordability's one-time lump
  // sum -- see lib/monthlyDebtCapacity.ts. Uses the full debt rows (not
  // payoffCandidates) because it needs each debt's own frequency/name for the
  // monthly rollup, and does its own transfer-covered filtering.
  const monthlyCapacity = computeMonthlyDebtCapacity({
    startingCash: startingCash.amount,
    startingCashAsOf: startingCash.effectiveAsOf ?? startingCash.asOf,
    income,
    bills,
    debts,
  })

  // Per-account split (Sep 9 2026, Vince): "53rd only gets $1660 per
  // paycheck to save and pay [mortgage/car/personal loan]... Chime gets the
  // rest to pay utilities and credit cards. If I spend all that [pooled]
  // money I will not have enough for the car payment [and] personal loan."
  // Only activates when the user has actually linked bills/debts/income to
  // 2+ checking accounts (see lib/accountSafeToSpend.ts) -- everyone else
  // keeps seeing the exact pooled cards above, untouched.
  const split = computeAccountSplitSafeToSpend({
    checkingAccounts: checkingRows,
    income,
    bills,
    debts,
    goals,
    todayISO,
    savingsAccountIds,
  })

  // Sep 11 2026, Vince: "I don't like the way this is laid out. It's way too
  // complicated and most people won't want this much detail... We need to
  // create a detailed version and a simplified version... with a toggle."
  //
  // Both trees are built here, from the SAME computed results, and handed to
  // a client switch. Simple is not a different calculation and must never
  // become one -- it is the same numbers with the reasoning hidden.
  const simpleView = split.isSplit ? (
    <div className="space-y-5">
      {split.accounts.map(({ account, cycle, affordability: accountAffordability }) => (
        <SimpleSafeToSpendCard
          key={account.id}
          accountName={account.name}
          result={cycle}
          affordability={accountAffordability}
        />
      ))}
    </div>
  ) : (
    <SimpleSafeToSpendCard result={safeToSpendResult} affordability={affordability} uncounted={uncounted} />
  )

  const detailedView = split.isSplit ? (
    <div className="space-y-10">
      <p className="max-w-2xl text-sm text-muted">
        You&apos;ve linked bills, debts, or paychecks to more than one checking account, so these are split by
        account -- money reserved for one account&apos;s bills is never counted as safe to spend out of another.
      </p>
      {split.accounts.map(({ account, cycle, monthly, affordability: accountAffordability, monthlyDebtCapacity: accountMonthlyCapacity, classifiedBills: accountBills, classifiedDebts: accountDebts, coveredDebts: accountCovered }) => (
        <div key={account.id}>
          <h2 className="mb-3 text-lg font-semibold text-primary">{account.name}</h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PaycheckCountdown
              result={cycle}
              startingCash={{ amount: cycle.startingCash, source: cycle.startingCashSource, asOf: cycle.startingCashAsOf }}
              classifiedBills={accountBills}
              classifiedDebts={accountDebts}
              coveredDebts={accountCovered}
            />
            <div className="space-y-6">
              <MonthlySafeToSpendCard result={monthly} />
              <ExtraDebtPaymentCard affordability={accountAffordability} />
              <MonthlyDebtCapacityCard capacity={accountMonthlyCapacity} />
            </div>
          </div>
        </div>
      ))}
      {(split.unassignedBillsTotal > 0 || split.unassignedDebtsTotal > 0) && (
        <p className="max-w-2xl text-xs text-muted">
          Not tied to a specific account above, so not part of either account&apos;s numbers: bills/debts without
          an account assigned in Bills &amp; Debts. Assign an account to each one to have it counted.
        </p>
      )}
    </div>
  ) : (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <PaycheckCountdown
        result={safeToSpendResult}
        startingCash={startingCash}
        classifiedBills={classifiedBills}
        classifiedDebts={classifiedDebts}
        coveredDebts={coveredDebts}
        risk={risk}
        lookahead={lookahead}
        uncounted={uncounted}
      />
      <div className="space-y-6">
        <MonthlySafeToSpendCard result={monthlyResult} />
        <ExtraDebtPaymentCard affordability={affordability} />
        <MonthlyDebtCapacityCard capacity={monthlyCapacity} />
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-4 flex items-center gap-2.5">
        <PiggyBank size={24} className="text-emerald-400" />
        <h1 className="text-2xl font-bold text-primary">Safe to Spend</h1>
      </div>

      {fromSetup && (
        <div className="mb-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5">
          <p className="font-semibold text-primary">You&apos;re set up. Here&apos;s how your number works:</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-secondary">
            <li>It starts from the checking balance you entered.</li>
            <li>
              Every bill and debt payment is set aside before its due day, and each paycheck is counted on the day it
              lands.
            </li>
            <li>The lowest your balance gets along the way is what&apos;s safe to spend today.</li>
          </ol>
          <p className="mt-2 text-xs text-muted">Savings and goals are never subtracted. Update your balance any time below.</p>
        </div>
      )}
      {split.isSplit && <UncountedItemsNotice items={uncounted} className="mb-4" />}
      {split.isSplit && risk && (
        <div className="mb-4">
          <PlanRiskBanner risk={risk} />
        </div>
      )}

      <SafeToSpendModeSwitch simple={simpleView} detailed={detailedView} />

      {/* Jan 2 2027 (audit Phase 1): the balance editor that used to live
          only on Survival Mode. /survival-mode now redirects here (to this
          anchor), and "Add your real balance" links point here too. */}
      <section id="balances" className="mt-10 scroll-mt-24">
        <h2 className="mb-1 text-lg font-semibold text-primary">Your balances</h2>
        <p className="mb-4 text-sm text-muted">
          Safe to Spend starts from your checking balance. Update it whenever you check your bank.
        </p>
        <CashBalanceEditor startingCash={startingCash} accounts={accountsWithProjection} />
      </section>
    </div>
  )
}
