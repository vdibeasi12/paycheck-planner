"use client"

import Link from "next/link"
import { useState } from "react"
import { Shield, ChevronDown, Wrench, Eye, CheckCircle2 } from "lucide-react"
import { useFormatCurrency } from "@/lib/i18n/formatCurrency"
import type { PlanResilienceResult, AccountPlanResilience } from "@/lib/planResilience"
import { excludeTransferCoveredDebts, type CycleIncome } from "@/lib/paycheckCycles"
import { buildPaycheckRows, type PaycheckRow } from "@/lib/paycheckRows"
import { ALONE_HEADING, ALONE_LABEL, WITH_CASH_HEADING, WITH_CASH_LABEL, periodStart } from "@/lib/paycheckLabels"
import { ALONE_TONE, WITH_CASH_TONE } from "./paycheckTones"
import StressTestPanel from "./StressTestPanel"
import PlanDriftSummary, { type PlanDriftSummaryProps } from "./PlanDriftSummary"

type BillRow = { id: string; name: string; amount: number; due_date: number | null }
type DebtRow = {
  id: string
  name: string
  minimum_payment: number
  due_date: number | null
  covered_by_transfer?: boolean | null
  grace_period_days?: number | null
  paid_through?: string | null
}

type Props = {
  result: PlanResilienceResult
  bills: BillRow[]
  debts: DebtRow[]
  income: CycleIncome[]
  // CRITICAL FIX (Sep 9 2026, Vince, live screenshot): "Paycheck Shield is
  // still calculating 100% and that's incorrect." When the user has linked
  // bills/debts/income to 2+ checking accounts (same evidence gate as Safe
  // to Spend's own split -- see lib/accountSafeToSpend.ts), the page passes
  // this instead of relying on `result`/`bills`/`debts`/`income` above --
  // one block per account instead of one pooled block, so a real shortfall
  // isolated to one account can't be averaged away by a healthier one.
  // Undefined/empty means "not split".
  accountSections?: AccountPlanResilience<BillRow, DebtRow>[]
  // The combined score when split -- the MINIMUM of each account's own
  // strengthScore, not an average (see lib/planResilience.ts). Ignored
  // when accountSections is absent.
  overallStrengthScore?: number
  // Jan 2 2027 (audit Phase 3): Plan Drift's "what changed" now shows here,
  // above the paychecks, instead of only on its own page.
  drift?: PlanDriftSummaryProps | null
}

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function strengthLabel(score: number): { label: string; className: string } {
  if (score >= 80) return { label: "STRONG", className: "text-brand" }
  if (score >= 50) return { label: "OK", className: "text-amber-400" }
  return { label: "VULNERABLE", className: "text-red-400" }
}

function FixLine({ row, formatMoney }: { row: PaycheckRow; formatMoney: (n: number) => string }) {
  const fix = row.fix
  if (fix.kind === "move_bill") {
    return (
      <p className="flex items-start gap-2 text-sm text-primary">
        <Wrench size={15} className="mt-0.5 shrink-0 text-brand" />
        <span>
          <span className="font-[600]">One fix:</span> move {fix.name} ({formatMoney(fix.amount)}) to after this
          paycheck and you&apos;d have{" "}
          <span className={fix.balanceAfterFix >= 0 ? "text-brand" : "text-red-400"}>{formatMoney(fix.balanceAfterFix)}</span>{" "}
          once it lands.{" "}
          <Link href="/bills-debts" className="font-[600] text-brand hover:underline">
            Edit bill
          </Link>
        </span>
      </p>
    )
  }
  if (fix.kind === "pause_goal") {
    return (
      <p className="flex items-start gap-2 text-sm text-primary">
        <Wrench size={15} className="mt-0.5 shrink-0 text-brand" />
        <span>
          <span className="font-[600]">One fix:</span> skip this period&apos;s goal contribution ({formatMoney(fix.amount)})
          and you&apos;d have{" "}
          <span className={fix.balanceAfterFix >= 0 ? "text-brand" : "text-red-400"}>{formatMoney(fix.balanceAfterFix)}</span>{" "}
          once it lands.{" "}
          <Link href="/goals" className="font-[600] text-brand hover:underline">
            Edit goals
          </Link>
        </span>
      </p>
    )
  }
  if (fix.kind === "earlier_shortfall") {
    return (
      <p className="flex items-start gap-2 text-sm text-primary">
        <Wrench size={15} className="mt-0.5 shrink-0 text-brand" />
        <span>
          <span className="font-[600]">Fix the {formatDate(fix.firstShortDate)} paycheck first.</span> This one starts
          short because that one comes up short, so fixing it fixes this one too.
        </span>
      </p>
    )
  }
  if (fix.kind === "debt_minimums") {
    return (
      <p className="flex items-start gap-2 text-sm text-primary">
        <Wrench size={15} className="mt-0.5 shrink-0 text-brand" />
        <span>
          <span className="font-[600]">What&apos;s in the way:</span> {formatMoney(fix.amount)} of debt minimums.
          Changing those means changing your payoff plan.{" "}
          <Link href="/debt" className="font-[600] text-brand hover:underline">
            See your debts
          </Link>
        </span>
      </p>
    )
  }
  if (fix.kind === "watch") {
    return (
      <p className="flex items-start gap-2 text-sm text-secondary">
        <Eye size={15} className="mt-0.5 shrink-0 text-amber-400" />
        <span>
          <span className="font-[600] text-primary">Heads up:</span> a surprise like &ldquo;{fix.scenarioLabel}&rdquo; in
          this pay period would leave you short.
        </span>
      </p>
    )
  }
  return (
    <p className="flex items-start gap-2 text-sm text-secondary">
      <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" />
      <span>No change needed. It holds up against all {fix.scenarioCount} surprises in the stress test below.</span>
    </p>
  )
}

function PaycheckRowCard({ row, isFirst }: { row: PaycheckRow; isFirst: boolean }) {
  const formatMoney = useFormatCurrency()
  const [open, setOpen] = useState(false)
  const alone = ALONE_TONE[row.alone.level]
  const cash = WITH_CASH_TONE[row.withCash.verdict]
  const gap = row.alone.cushion

  return (
    <div className="rounded-2xl border border-default bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-base font-[600] text-primary">
            {formatDate(row.date)} paycheck{isFirst ? " (next)" : ""}
          </p>
          <p className="text-sm text-muted">{formatMoney(row.amount)} expected</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-[600] ${cash.chip}`}>
          {WITH_CASH_HEADING}: {WITH_CASH_LABEL[row.withCash.verdict]}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-3 flex w-full items-center justify-between rounded-lg bg-surface-alt px-3 py-2 text-left text-sm text-secondary hover:text-primary"
      >
        <span>
          Bills and debts due {formatDate(periodStart(row.windowStart))} &ndash; {formatDate(row.date)}:{" "}
          <span className="font-[600] text-primary">{formatMoney(row.committed)}</span>
          {row.items.length > 0 ? ` (${row.items.length})` : ""}
        </span>
        {row.items.length > 0 && (
          <ChevronDown size={15} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        )}
      </button>
      {open && row.items.length > 0 && (
        <div className="mt-2 space-y-1 px-3">
          {row.items.map((item, i) => (
            <div key={i} className="flex justify-between text-xs text-muted">
              <span>
                {item.name} ({formatDate(item.occurrenceDate)})
              </span>
              <span>{formatMoney(item.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-default px-3 py-2">
          <p className="text-xs text-muted">{ALONE_HEADING}</p>
          <p className={`mt-0.5 flex items-center gap-1.5 text-sm font-[600] ${alone.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${alone.dot}`} />
            {ALONE_LABEL[row.alone.level]} &middot; {row.alone.pct}%
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {gap >= 0
              ? `${formatMoney(gap)} more than this period's bills`
              : `${formatMoney(Math.abs(gap))} less than this period's bills`}
          </p>
        </div>
        <div className="rounded-lg border border-default px-3 py-2">
          <p className="text-xs text-muted">{WITH_CASH_HEADING}</p>
          <p className={`mt-0.5 flex items-center gap-1.5 text-sm font-[600] ${cash.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${cash.dot}`} />
            {WITH_CASH_LABEL[row.withCash.verdict]}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            <span className={row.withCash.balanceAfter >= 0 ? "text-secondary" : "text-red-400"}>
              {formatMoney(row.withCash.balanceAfter)}
            </span>{" "}
            projected in checking once it lands
          </p>
        </div>
      </div>

      <div className="mt-3 border-t border-default pt-3">
        <FixLine row={row} formatMoney={formatMoney} />
      </div>
    </div>
  )
}

// One account's (or the pooled) paychecks, stress test and score. Pulled
// out so the split rendering below can repeat it once per account.
function PaycheckShieldBlock({
  title,
  result,
  bills,
  debts,
  income,
}: {
  title?: string
  result: PlanResilienceResult
  bills: BillRow[]
  debts: DebtRow[]
  income: CycleIncome[]
}) {
  if (!result.hasPlan) {
    return (
      <div>
        {title && <h2 className="mb-3 text-lg font-semibold text-primary">{title}</h2>}
        <p className="text-muted">
          Add income with a pay date, plus bills and debts linked to this account, to see how this account&apos;s
          paychecks hold up.
        </p>
      </div>
    )
  }

  const rowDebts = excludeTransferCoveredDebts(debts, income).map((d) => ({ ...d, amount: d.minimum_payment }))
  const rows = buildPaycheckRows(result.cycles, bills, rowDebts, result.scenarioResults)
  const strength = strengthLabel(result.strengthScore)

  return (
    <div className="space-y-4">
      {title && <h2 className="text-lg font-semibold text-primary">{title}</h2>}

      {rows.map((row, i) => (
        <PaycheckRowCard key={row.date} row={row} isFirst={i === 0} />
      ))}

      <StressTestPanel scenarioResults={result.scenarioResults} />

      <div className="rounded-2xl border border-default bg-surface p-5">
        <div className="flex items-end gap-3">
          <span className="text-4xl font-[700] text-primary">{result.strengthScore}</span>
          <span className="pb-1 text-muted">/ 100</span>
          <span className={`pb-1.5 ml-1 text-sm font-[600] tracking-wide ${strength.className}`}>{strength.label}</span>
        </div>
        <p className="mt-2 text-sm text-muted">
          Stress-test score: how well {title ? "this account's" : "your"} cash absorbs the {result.scenarioResults.length}{" "}
          surprises above over the next {result.cycles.length} paychecks. It counts the cash you already have, so it
          can read Strong even when a paycheck is tight on its own. Not an industry benchmark.
        </p>
      </div>
    </div>
  )
}

/**
 * Paycheck Shield -- stress-tests the paycheck plan lib/planResilience.ts
 * already projects from income/bills/debts/goals. The question isn't "how
 * much money do I have," it's "how much can this plan withstand before a
 * specific paycheck comes up short." No bank transaction feed involved.
 */
export default function PaycheckShieldView({ result, bills, debts, income, accountSections, overallStrengthScore, drift }: Props) {
  const isSplit = !!accountSections && accountSections.length > 0

  if (!isSplit && !result.hasPlan) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-light border border-brand-light">
            <Shield size={22} className="text-brand" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-primary">Paycheck Shield</h1>
            <p className="text-sm text-muted">Your next paychecks, and whether each one is covered.</p>
          </div>
        </div>
        <p className="mt-8 text-muted">
          Add your income with a pay date, plus your bills and debts, to see how each paycheck holds up.{" "}
          <Link href="/income" className="font-[600] text-brand hover:underline">
            Add income
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-light border border-brand-light">
          <Shield size={22} className="text-brand" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-primary">Paycheck Shield</h1>
          <p className="text-sm text-muted">Your next paychecks, and whether each one is covered.</p>
        </div>
      </div>

      <p className="max-w-2xl text-sm text-muted">
        Each paycheck gets two checks. <span className="text-secondary">{ALONE_HEADING}</span> compares it with the
        bills and debts due in its pay period. <span className="text-secondary">{WITH_CASH_HEADING}</span> adds the
        money already in checking, the same way Safe to Spend does. Tight on its own is fine when your cash covers it.
      </p>

      {drift && <PlanDriftSummary {...drift} />}

      {isSplit ? (
        <div className="space-y-10">
          <p className="max-w-2xl text-sm text-muted">
            You've linked bills, debts, or paychecks to more than one checking account, so this is stress-tested
            per account -- a shortfall in one account is never averaged away by a healthier balance sitting in
            another.
          </p>
          {overallStrengthScore != null && (
            <div className="rounded-2xl border border-default bg-gradient-to-br from-surface to-surface-alt p-6 shadow-lg">
              <p className="text-xs font-[600] uppercase tracking-wide text-muted mb-2">Overall stress-test score (weakest account)</p>
              <div className="flex items-end gap-3">
                <span className="text-5xl font-[700] text-primary">{overallStrengthScore}</span>
                <span className="pb-1 text-muted">/ 100</span>
                <span className={`pb-1.5 ml-1 text-sm font-[600] tracking-wide ${strengthLabel(overallStrengthScore).className}`}>
                  {strengthLabel(overallStrengthScore).label}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">
                The lower of your two accounts' own scores below, not an average -- money doesn't move between
                accounts on its own, so the plan is only as strong as its weakest one.
              </p>
            </div>
          )}
          {accountSections!.map(({ account, result: accountResult, bills: accountBills, debts: accountDebts, income: accountIncome }) => (
            <PaycheckShieldBlock
              key={account.id}
              title={account.name}
              result={accountResult}
              bills={accountBills}
              debts={accountDebts}
              income={accountIncome}
            />
          ))}
        </div>
      ) : (
        <PaycheckShieldBlock result={result} bills={bills} debts={debts} income={income} />
      )}
    </div>
  )
}
