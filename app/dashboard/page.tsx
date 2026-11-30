import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"

import SummaryCards from "@/app/components/SummaryCards"
import DebtList from "@/app/components/DebtList"
import DebtStrategyRace from "@/app/components/DebtStrategyRace"
import PaywallOverlay from "@/app/components/PaywallOverlay"
import InfoHint from "@/app/components/InfoHint"
import PaycheckCountdown from "@/app/components/PaycheckCountdown"
import WhatIfSpend from "@/app/components/WhatIfSpend"
import PaycheckSurplusPrompt from "@/app/components/PaycheckSurplusPrompt"
import { computeSafeToSpend, withStartingCash } from "@/lib/safeToSpend"
import { detectClosedCycleSurplus } from "@/lib/paycheckSurplus"
import { detectStartingCycleSnapshot } from "@/lib/planDrift"
import {
  classifyItemsAroundCycle,
  excludeTransferCoveredDebts,
  projectPaycheckCycles,
  toISODate,
} from "@/lib/paycheckCycles"
import { nearestWeakCycle, buildUpcomingForecast } from "@/lib/planResilience"
import { resolveStartingCash, savingsAccountIdsOf, type CashAccountRow } from "@/lib/cashBalance"
import { computeAccountSplitSafeToSpend } from "@/lib/accountSafeToSpend"
import { computeCapacityForCycles, generatePaycheckTalk } from "@/lib/paycheckCapacity"
import PaycheckTalkCard from "@/app/components/PaycheckTalkCard"
import AchievementsStrip from "@/app/components/AchievementsStrip"
import ReferralCard from "@/app/components/ReferralCard"
import PaywallCard from "@/app/components/PaywallCard"
import { canUseCharts as planCanUseCharts, canUseSnowball as planCanUseSnowball, canUseAI as planCanUseAI } from "@/lib/permissions"
import DashboardCharts from "@/app/components/DashboardCharts"
import AIInsightPanel from "@/app/components/AIInsightPanel"
import WhatsNewBanner from "@/app/components/WhatsNewBanner"
import { maybeSendWelcomeEmail } from "@/lib/sendWelcomeEmail"
import { monthlyFactor } from "@/lib/monthlyFactor"
import { findBillDebtOverlaps } from "@/lib/billDebtOverlap"
import BillDebtOverlapWarning from "@/app/components/BillDebtOverlapWarning"
import { bumpActivityStreak } from "@/lib/activityStreak"
import DataLoadError from "@/app/components/DataLoadError"
import { newLoadTracker, rowsOrFail, didAnyLoadFail } from "@/lib/dataLoad"
import PaycheckSnapshotCard from "@/app/components/PaycheckSnapshotCard"
import { buildPaycheckSnapshot } from "@/lib/paycheckSnapshot"
import { computeNetWorth } from "@/lib/netWorth"
import { TIERS } from "@/lib/plans"

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // Best-effort last-seen timestamp for the inactivity push trigger
  // (app/api/cron/inactivity-nudge), plus the "On a Roll"/"Streak Master"
  // activity streak bump (lib/activityStreak.ts). Not awaited -- a dashboard
  // load shouldn't wait on either, and a failure in one shouldn't break the
  // other or the page.
  void (async () => {
    try {
      await supabase
        .from("profiles")
        .update({ last_active_at: new Date().toISOString() })
        .eq("id", user.id)
    } catch {
      // best-effort only
    }
  })()
  void bumpActivityStreak(supabase, user.id)

  // Speed (Nov 29 2026, Vince: "when I click on a tab in the side bar it
  // takes a sec or two for the page to show"): these seven reads used to run
  // one after another, each waiting on the last -- about two seconds even for
  // an empty account. None depends on another, so they now go out together
  // and the page waits for the slowest one instead of the sum of all seven.
  // Each result is still checked exactly as before (rowsOrFail below).
  const [profileRes, debtsRes, incomeRes, billsRes, goalsRes, cashRowsResult, assetsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("plan, onboarded, welcome_email_sent, is_admin")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("debts").select("*").eq("user_id", user.id),
    supabase
      .from("income")
      .select("amount, frequency, income_type, next_pay_date, cash_account_id")
      .eq("user_id", user.id),
    supabase
      .from("bills")
      .select("id, name, amount, frequency, due_date, paid_through, bimonthly_parity, cash_account_id")
      .eq("user_id", user.id),
    supabase
      .from("financial_goals")
      .select("id, title, target_amount, current_amount, deadline, status")
      .eq("user_id", user.id),
    supabase
      .from("cash_accounts")
      .select("id, kind, name, balance, balance_as_of")
      .eq("user_id", user.id),
    supabase.from("assets").select("value").eq("user_id", user.id),
  ])
  const { data: profile } = profileRes

  // One-time welcome email on the first real dashboard load (idempotent).
  if (profile && profile.welcome_email_sent === false) {
    await maybeSendWelcomeEmail(user.id)
  }

  let plan = "free"
  if (profile?.plan) {
    plan = profile.plan
  }

  // See lib/dataLoad.ts: a failed query here must not become an empty list,
  // because every headline number on this page is derived from these rows and
  // an empty obligation list inflates them.
  const load = newLoadTracker()
  const debts = rowsOrFail(load, "debts", debtsRes)
  const totalDebt = debts.reduce((sum, d) => sum + (Number(d.balance) || 0), 0)
  const monthlyPayments = debts.reduce((sum, d) => sum + (Number(d.minimum_payment) || 0), 0)

  // QA fix (Aug 18 2026): "Debt Progress" below was hardcoded to 0 -- it
  // never actually computed anything. original_balance is set once when a
  // debt is created (and never overwritten by later edits or bank syncs,
  // see app/debts/page.tsx / lib/plaid.ts), so today's balance vs that
  // starting point is real progress. Only debts that have original_balance
  // tracked are counted, on both sides of the ratio -- older debts from
  // before this field existed are left out entirely rather than silently
  // treated as 0% progress, which would understate this number for anyone
  // with a mix of old and new debts. Uses every debt, not just ones still
  // owed, so a fully paid-off debt (balance 0) correctly contributes 100%
  // and this hits 100% once you're debt-free, matching the card's own
  // hint text. Clamped to 0-100% for this single glanceable stat -- see
  // /analytics for the fuller per-debt picture, including a debt whose
  // balance grew.
  const debtsWithOriginal = debts.filter(
    (d) => d.original_balance != null && Number(d.original_balance) > 0
  )
  const originalDebtTotal = debtsWithOriginal.reduce(
    (sum, d) => sum + (Number(d.original_balance) || 0),
    0
  )
  const paidDownTotal = debtsWithOriginal.reduce(
    (sum, d) => sum + ((Number(d.original_balance) || 0) - (Number(d.balance) || 0)),
    0
  )
  const percentPaid =
    originalDebtTotal > 0 ? Math.max(0, Math.min(100, (paidDownTotal / originalDebtTotal) * 100)) : 0

  const income = rowsOrFail(load, "income", incomeRes)
  // "transfer" rows are money moving between the user's own accounts (e.g. a
  // CSV-detected "Transfer from Chime Checking Account"), not real income.
  // lib/safeToSpend.ts applies this same exclusion internally, so it's not
  // re-filtered here -- the raw `income` array (with next_pay_date) is
  // passed straight into computeSafeToSpend below.

  const bills = rowsOrFail(load, "bills", billsRes)
  const monthlyBills = bills.reduce(
    (sum, b) => sum + (Number(b.amount) || 0) * monthlyFactor(b.frequency),
    0
  )

  // QA fix (Aug 15 2026): flags (never blocks) likely duplicates between
  // Bills and Debts -- e.g. a mortgage tracked as a debt that also got
  // entered as a recurring bill. Bills and debt payments are summed
  // separately everywhere (including Safe-to-Spend below), so an
  // undetected duplicate here means that payment is silently counted twice.
  const billDebtOverlaps = findBillDebtOverlaps(bills, debts)

  // id/title added (Aug 26 2026, Paycheck Surplus) so the surplus prompt's
  // goal picker doesn't need a second query -- every other read of `goals`
  // below only ever used the four original columns, so this is additive.
  const { data: goalsData } = goalsRes
  const goals = Array.isArray(goalsData) ? goalsData : []

  // Paycheck-cycle Safe-to-Spend (lib/safeToSpend.ts) -- replaces the old
  // flat "this calendar month" version. Same debts/income already fetched
  // above; bills/income just needed due_date/next_pay_date added to their
  // selects.
  let safeToSpendResult = computeSafeToSpend({ income, bills, debts, goals })

  // QA fix (Sep 3 2026, Vince): "$1,631.37 safe to spend, but my mortgage is
  // due this month" -- the math was right (the mortgage's due day had
  // already passed this month, so it's assumed already paid from the PRIOR
  // paycheck), but the number was still just a projection off "last
  // paycheck," not real money. Ground it in the user's real Checking
  // balance when they've entered one (see lib/cashBalance.ts) -- projected
  // forward from whenever it was accurate using the same income/bills/debts
  // already on file, so it doesn't go stale -- falling back to the original
  // projection when they haven't entered one yet.
  const todayISOForCash = toISODate(new Date())
  const cashRows = rowsOrFail(load, "account balances", cashRowsResult) as CashAccountRow[]

  // Every dollar figure on this page comes from the rows above. If any of
  // them failed to load, show an honest error instead of numbers built on a
  // silently-empty list -- see lib/dataLoad.ts.
  if (didAnyLoadFail(load)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-2xl font-bold text-primary">Dashboard</h1>
        <DataLoadError missing={load.failed} />
      </div>
    )
  }
  const checkingRows = cashRows.filter((r) => r.kind === "checking")

  // Net worth (Nov 29 2026): was netWorth={-totalDebt}, which ignored every
  // dollar the user owns and showed "-$0.00" on a new account. Same rule as
  // the PDF summary -- see lib/netWorth.ts. Bank-synced balances are a
  // best-effort extra: a failed read just means they are not counted.
  const { data: syncedAssetRows } = assetsRes
  const netWorth = computeNetWorth({
    cashBalances: cashRows.map((r) => r.balance),
    syncedAssetValues: (Array.isArray(syncedAssetRows) ? syncedAssetRows : []).map((a) => a.value),
    totalDebt,
  })

  // First-run (Nov 29 2026): nothing entered yet means every card below is
  // $0 or a "add something" message. Lead with one clear next step instead.
  const needsSetup = income.length === 0 && bills.length === 0 && cashRows.length === 0
  // Show the plan's customer-facing name ("Autopilot"), not its internal id
  // ("connected").
  const planName = TIERS.find((t) => t.id === plan)?.name ?? plan
  // Sep 11 2026, Vince: "stop counting the savings in Chime, that is for
  // emergency money only... it's not to be used to pay bills or debt."
  // Anything linked to a savings account is kept out of every spendable
  // figure -- see resolveStartingCash in lib/cashBalance.ts.
  const savingsAccountIds = savingsAccountIdsOf(cashRows)
  const startingCash = resolveStartingCash(
    checkingRows,
    { income, bills, debts, todayISO: todayISOForCash, savingsAccountIds },
    safeToSpendResult.lastPaycheckAmount
  )
  safeToSpendResult = withStartingCash(safeToSpendResult, startingCash)

  // Same "why isn't my mortgage counted" transparency as Survival Mode --
  // splits bills/debts into "still to come before payday" (what's actually
  // subtracted above) vs "already due earlier this cycle" (assumed already
  // paid, so excluded) instead of letting a big bill just silently vanish.
  // Debts marked covered_by_transfer (paid automatically from a linked
  // transfer -- see lib/paycheckCycles.ts) are left out of this list
  // entirely, same as they're left out of billsDue/debtsDue above: they're
  // not part of what this paycheck covers.
  const spendableDebts = excludeTransferCoveredDebts(debts, income)
  // Only show a debt as "covered by transfer" here if it's ACTUALLY excluded
  // above -- covered_by_transfer alone is no longer trusted without a real
  // transfer on record (see excludeTransferCoveredDebts), so this list must
  // agree with spendableDebts instead of re-reading the raw flag on its own.
  const spendableDebtIds = new Set(spendableDebts.map((d) => d.id))
  const coveredDebts = debts
    .filter((d) => d.covered_by_transfer && !spendableDebtIds.has(d.id))
    .map((d) => ({ name: d.name, amount: Number(d.minimum_payment) || 0 }))


  let classifiedBills: ReturnType<typeof classifyItemsAroundCycle<typeof bills[number]>> = []
  let classifiedDebts: ReturnType<typeof classifyItemsAroundCycle<typeof debts[number]>> = []
  if (safeToSpendResult.windowEndDate) {
    const todayISO = toISODate(new Date())
    classifiedBills = classifyItemsAroundCycle(bills, todayISO, safeToSpendResult.windowEndDate, safeToSpendResult.lastPaycheckDate)
    classifiedDebts = classifyItemsAroundCycle(
      spendableDebts.map((d) => ({ ...d, amount: d.minimum_payment })),
      todayISO,
      safeToSpendResult.windowEndDate,
      safeToSpendResult.lastPaycheckDate,
      { extendForNextOccurrence: true }
    )
  }

  // Per-account split (Sep 9 2026, Vince) -- same reasoning and same
  // lib/accountSafeToSpend.ts call as app/safe-to-spend/page.tsx; the
  // headline "Safe to spend" card must never show a different number here
  // than it does there for the same user. Only activates when the user has
  // actually linked bills/debts/income to 2+ checking accounts. The
  // forward-looking widgets below this card (What-If, Paycheck Talk,
  // Surplus/Drift, the "Then what" lookahead, Paycheck Shield's own risk
  // banner) still project the pooled total -- not yet made account-aware,
  // a deliberate scope cut communicated to Vince rather than an oversight --
  // so they're hidden (not shown with a silently-wrong number) once split.
  const accountSplit = computeAccountSplitSafeToSpend({
    checkingAccounts: checkingRows,
    income,
    bills,
    debts,
    goals,
    todayISO: todayISOForCash,
    savingsAccountIds,
  })

  // Paycheck Capacity / "If This Paycheck Could Talk" (Aug 26 2026): reuses
  // the same projected cycles Paycheck Shield already computes -- no new
  // table, nothing persisted. Compares the soonest upcoming paycheck against
  // the one after it and, when the gap is real, recommends which one should
  // absorb an optional extra payment. Null when there's no projectable plan
  // yet (no income/pay date), same condition safeToSpendResult and the
  // Surplus/Drift detectors below already handle gracefully.
  // Seeded with the same real starting cash Safe to Spend above already
  // grounds itself in (see lib/cashBalance.ts), so nearTermRisk below
  // agrees with the Safe to Spend number instead of judging every cycle as
  // if it started from zero (QA fix, Sep 4 2026 -- see lib/planResilience.ts).
  const upcomingCycles = projectPaycheckCycles({ income, bills, debts, goals, startingCash: startingCash.amount })
  const paycheckTalk = generatePaycheckTalk(computeCapacityForCycles(upcomingCycles))

  // Cross-links Paycheck Shield's own projection right here -- Safe to
  // Spend only ever looks at the very next paycheck, so a bill landing two
  // paychecks out (a mortgage, say) can leave this card looking calm while
  // Paycheck Shield already knows that later cycle is in trouble.
  const nearTermRisk = nearestWeakCycle(upcomingCycles)

  // "Then what" (Sep 4 2026, Vince): "if I have this much then how will I
  // be able to pay my mortgage Oct 1, car payment Sept 15, and personal
  // loan sept 22nd" -- names the bills/debts landing in each of the next
  // few REAL paychecks after this one (upcomingCycles[0] is the one Safe to
  // Spend above already covers) and whether the running balance still
  // covers them. 3 lookahead cycles, not 2 -- a debt with a real grace
  // period (the mortgage itself, nominally due the 1st but not effectively
  // due until the 16th) can land a full 3 paychecks out, past where a
  // shorter window would ever show it. Same cycles/starting cash as
  // everything else on this page, so it can't disagree with Safe to Spend
  // or Paycheck Shield.
  const lookahead = buildUpcomingForecast(
    upcomingCycles.slice(1, 4),
    bills,
    spendableDebts.map((d) => ({ ...d, amount: d.minimum_payment }))
  )

  // Paycheck Surplus (Aug 26 2026): if a cycle just closed with money still
  // left in it (per the same Safe-to-Spend math above), record one decision
  // row for it -- upsert with ignoreDuplicates so this is a no-op on every
  // dashboard load after the first for that cycle, whether or not the user
  // has already resolved it. Best-effort: a failure here shouldn't break the
  // dashboard.
  const surplusDetection = detectClosedCycleSurplus({ income, bills, debts, goals })
  if (surplusDetection) {
    await supabase
      .from("paycheck_surplus_decisions")
      .upsert(
        {
          user_id: user.id,
          cycle_date: surplusDetection.cycleDate,
          surplus_amount: surplusDetection.surplusAmount,
        },
        { onConflict: "user_id,cycle_date", ignoreDuplicates: true }
      )
  }

  const { data: pendingSurplus } = await supabase
    .from("paycheck_surplus_decisions")
    .select("id, cycle_date, surplus_amount")
    .eq("user_id", user.id)
    .eq("resolved", false)
    .order("cycle_date", { ascending: false })
    .limit(1)
    .maybeSingle()

  // Plan Drift (Aug 26 2026): if a cycle just STARTED (the opposite moment
  // from Surplus above), freeze its computed breakdown as the "original
  // plan" before the user has a chance to edit anything. Same
  // upsert-with-ignoreDuplicates pattern -- a no-op on every load after the
  // first for that cycle. The /plan-drift page reads this back and
  // recomputes the live version to diff against it.
  const driftSnapshot = detectStartingCycleSnapshot({ income, bills, debts, goals })
  if (driftSnapshot) {
    await supabase
      .from("paycheck_plan_snapshots")
      .upsert(
        {
          user_id: user.id,
          cycle_date: driftSnapshot.cycleDate,
          amount: driftSnapshot.amount,
          bills_amount: driftSnapshot.billsAmount,
          debts_amount: driftSnapshot.debtsAmount,
          goals_amount: driftSnapshot.goalsAmount,
          flexible_amount: driftSnapshot.flexibleAmount,
        },
        { onConflict: "user_id,cycle_date", ignoreDuplicates: true }
      )
  }

  // The first screen (Sep 12 2026, Vince: "can the actual app look like
  // this?"). One card that reads as a sentence -- what is in checking, what
  // is coming, what leaves, what is left -- built entirely from the result
  // above by lib/paycheckSnapshot.ts. Null when there is no projectable plan
  // yet, and deliberately skipped when the account split is active: two
  // accounts cannot be honestly summarised as one number, and showing the
  // pooled figure there is exactly the kind of quiet lie this page has been
  // audited for twice.
  const snapshot = accountSplit.isSplit ? null : buildPaycheckSnapshot(safeToSpendResult)

  // Admins act as the top (connected) tier so they can use/test every feature.
  const effectivePlan = profile?.is_admin ? "connected" : plan
  const canUseCharts = planCanUseCharts(effectivePlan)
  const canUseSnowball = planCanUseSnowball(effectivePlan)
  const canUseAI = planCanUseAI(effectivePlan)

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">

      {/* Compact by design. The old two-line title block with the plan name
          under it took the top of the screen to tell the user something they
          already know, above the number they came for. */}
      <div data-tour="dash-title" className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted">
          Plan: <span className="text-secondary">{planName}</span>
        </p>
      </div>

      {/* Nov 30 2026: one-time announcement of the newest release
          (lib/whatsNew.ts); dismissible, and gone until the next one. */}
      <WhatsNewBanner />

      {/* Warnings stay ABOVE the snapshot even though they interrupt it. A
          duplicated bill or an unresolved surplus changes what the number
          below means, and quieting a money warning for the sake of a calm
          first screen would be the wrong trade. Both are conditional and
          neither is on screen most days. */}
      {needsSetup && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 shadow-lg">
          <h2 className="text-xl font-bold text-primary">Get your Safe to Spend number in 2 minutes</h2>
          <p className="mt-2 max-w-2xl text-secondary">
            Tell us about your paycheck, your checking balance and your main bills. We will show you exactly how
            much you can spend before your next payday without coming up short.
          </p>
          <Link
            href="/welcome"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 font-semibold text-black transition hover:bg-emerald-400"
          >
            Start setup <ArrowRight size={16} />
          </Link>
        </div>
      )}
      <BillDebtOverlapWarning overlaps={billDebtOverlaps} />
      {pendingSurplus && (
        <PaycheckSurplusPrompt
          decisionId={pendingSurplus.id}
          cycleDate={pendingSurplus.cycle_date}
          surplusAmount={Number(pendingSurplus.surplus_amount) || 0}
          debts={debts.map((d) => ({ id: d.id, name: d.name }))}
          goals={goals.map((g) => ({ id: g.id, title: g.title }))}
        />
      )}
      {/* ---------------------------------------------------------------
          THE FIRST SCREEN
          --------------------------------------------------------------- */}
      {snapshot && (
        <PaycheckSnapshotCard snapshot={snapshot} percentPaid={percentPaid} totalDebt={totalDebt} />
      )}

      {/* ---------------------------------------------------------------
          Everything below here is the detail. It is all still on this page,
          in the same order it was, and all of it is still correct -- it is
          just no longer competing with the answer for the top of the screen.
          Nov 29 2026: the small "THE DETAIL" divider label that used to sit
          here was removed -- it read like a leftover design-draft note.
          --------------------------------------------------------------- */}

      {accountSplit.isSplit ? (
        <div className="space-y-6">
          <p className="text-sm text-muted">
            You've linked bills, debts, or paychecks to more than one checking account, so this is split by
            account below -- money reserved for one account's bills is never counted as safe to spend out of
            another.
          </p>
          {accountSplit.accounts.map(({ account, cycle, classifiedBills: accountBills, classifiedDebts: accountDebts, coveredDebts: accountCovered }) => (
            <div key={account.id}>
              <h2 className="mb-2 text-base font-semibold text-primary">{account.name}</h2>
              <PaycheckCountdown
                result={cycle}
                startingCash={{ amount: cycle.startingCash, source: cycle.startingCashSource, asOf: cycle.startingCashAsOf }}
                classifiedBills={accountBills}
                classifiedDebts={accountDebts}
                coveredDebts={accountCovered}
              />
            </div>
          ))}
        </div>
      ) : (
        <PaycheckCountdown
          result={safeToSpendResult}
          startingCash={startingCash}
          classifiedBills={classifiedBills}
          classifiedDebts={classifiedDebts}
          coveredDebts={coveredDebts}
          risk={nearTermRisk}
          lookahead={lookahead}
        />
      )}
      {/* Sep 9 2026, Vince: "create a new section for safe to spend so it's
          not buried in several different places" -- that link now lives on
          the snapshot card at the top of the page instead of here, so there
          is one route to the full breakdown rather than two on one screen.
          When the account split is active there is no snapshot card, so it is
          still rendered here. */}
      {accountSplit.isSplit && (
        <Link
          href="/safe-to-spend"
          className="-mt-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:underline"
        >
          See this month&apos;s full breakdown too <ArrowRight size={14} />
        </Link>
      )}
      {/* What-If and Paycheck Talk both reason against ONE pooled Safe to
          Spend number -- not yet account-aware (see accountSplit above), so
          they're hidden rather than shown against a number that's wrong for
          a split household, once split is active. */}
      {!accountSplit.isSplit && <WhatIfSpend result={safeToSpendResult} />}
      {!accountSplit.isSplit && paycheckTalk && <PaycheckTalkCard narrative={paycheckTalk} />}
      <SummaryCards netWorth={netWorth.netWorth} totalDebt={totalDebt} monthlyPayments={monthlyPayments} percentPaid={percentPaid} />
      <DebtList debts={debts} />

      {/* Real, usage-tied upgrade prompt (Aug 29 2026): PaywallCard already
          existed fully built but was never mounted anywhere, so the only
          way a free user ever saw pricing was by hitting a blurred
          Charts/Snowball/AI panel further down the page. Once someone has
          actually added debt -- the moment the interest they're paying is a
          real number, not a hypothetical -- show them what upgrading gets
          them, right here instead of only behind the paywalled panels. */}
      {effectivePlan === "free" && debts.length > 0 && (
        <PaywallCard user={user} debts={debts} />
      )}

      {/* CHARTS */}
      <div className="relative bg-[#0f172a] border border-gray-700 rounded-xl p-6 overflow-hidden">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">Charts</h2>
          <InfoHint
            label="About Charts"
            text="Visual breakdowns of your balances and payoff trajectory over time. Included with Momentum and Accelerate."
          />
        </div>

        <div className={!canUseCharts ? "opacity-40 pointer-events-none" : ""}>
          <DashboardCharts debts={debts} />
        </div>

        {!canUseCharts && (
          <PaywallOverlay
            priceId="price_1TO2RmFv1EcTs6LYp5OOlvOK"
            title="Unlock Charts"
            description="Upgrade to Momentum to access charts."
          />
        )}
      </div>

      {/* SNOWBALL */}
      <div className="relative bg-[#0f172a] border border-gray-700 rounded-xl p-6 overflow-hidden">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">Snowball &amp; Avalanche</h2>
          <InfoHint
            label="About Snowball & Avalanche"
            text="Compares two payoff strategies - Snowball (smallest balance first) vs Avalanche (highest interest first) - so you can see which clears your debt faster. Accelerate."
          />
        </div>

        <div className={!canUseSnowball ? "opacity-40 pointer-events-none" : ""}>
          <DebtStrategyRace plan={effectivePlan} debts={debts} />
        </div>

        {!canUseSnowball && (
          <PaywallOverlay
            priceId="price_1TO2SSFv1EcTs6LYVswF0AwU"
            title="Unlock Debt Strategies"
            description="Accelerate plan required."
          />
        )}
      </div>

      {/* AI */}
      <div className="relative bg-[#0f172a] border border-gray-700 rounded-xl p-6 overflow-hidden">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">AI Insights</h2>
          <InfoHint
            label="About AI Insights"
            text="A quick AI read on the one thing that matters most this pay period: a payment at risk, a change in your plan, or which debt to tackle first. For anything else -- can I afford this, what's due before payday -- ask the AI Money Assistant, which answers from all of your numbers. Accelerate."
          />
        </div>

        <div className={!canUseAI ? "opacity-40 pointer-events-none" : ""}>
          <AIInsightPanel />
          {/* Nov 30 2026: the AI chat now answers from the user's own
              numbers (lib/financialContext.ts), so point to it from here. */}
          <Link
            href="/ai-chat"
            className="mt-4 inline-flex text-sm font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Ask the AI Money Assistant about your money &rarr;
          </Link>
        </div>

        {!canUseAI && (
          <PaywallOverlay
            priceId="price_1TO2SSFv1EcTs6LYVswF0AwU"
            title="Unlock AI Insights"
          />
        )}
      </div>

      {/* Referrals moved to the bottom of the page (Vince, Aug 27 2026) --
          it used to sit between the summary cards and the debt list, which
          broke up the "here's where you stand" flow with a share prompt
          before the user had even seen their own numbers. It's still on
          every dashboard load, just after everything else. */}
      {/* Moved down here Sep 12 2026 with the first-screen rebuild. This was
          the very first thing on the page, above the money -- a badge strip
          is a nice reward, but it is not what anyone opens this app to find
          out. */}
      <AchievementsStrip />

      <ReferralCard userId={user.id} />

    </div>
  )
}
