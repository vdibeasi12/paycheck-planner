"use client"

import Link from "next/link"
import { GitCompare } from "lucide-react"
import { useFormatCurrency } from "@/lib/i18n/formatCurrency"
import type { PlanBreakdown, DriftResult, DriftCategory } from "@/lib/planDrift"

export type PlanDriftSummaryProps = {
  planned: PlanBreakdown
  current: PlanBreakdown
  drift: DriftResult
}

const CATEGORY_LABEL: Record<DriftCategory, string> = {
  bills: "Bills",
  debts: "Debt",
  goals: "Goals",
  flexible: "Flexible",
}

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

// The one-sentence answer to "what changed since this pay period started",
// shared with the full Plan Drift page so both say the same thing.
export function driftSentence(drift: DriftResult, formatMoney: (n: number) => string): string {
  const shift = drift.biggestShift
  if (!shift) return "Right on plan so far this pay period -- nothing's shifted."
  const amount = formatMoney(Math.abs(shift.delta))
  const label = CATEGORY_LABEL[shift.category]
  return shift.delta < 0
    ? `You've redirected ${amount} away from ${label} toward flexible spending this pay period.`
    : `You've redirected ${amount} from flexible spending toward ${label} this pay period.`
}

/**
 * Jan 2 2027 (audit Phase 3, R5): Plan Drift's answer, shown as one line at
 * the top of Paycheck Shield instead of only on its own page. Same inputs as
 * /plan-drift (the snapshot saved the day the paycheck arrived, re-run with
 * today's bills, debts and goals) -- the full side-by-side stays one tap away.
 */
export default function PlanDriftSummary({ planned, current, drift }: PlanDriftSummaryProps) {
  const formatMoney = useFormatCurrency()
  const moved = Math.abs(current.flexibleAmount - planned.flexibleAmount) >= 0.01

  return (
    <div className="rounded-2xl border border-default bg-surface p-5">
      <div className="flex items-center gap-2">
        <GitCompare size={16} className="text-brand" />
        <p className="text-sm font-[600] text-primary">What changed since your {formatDate(planned.cycleDate)} payday</p>
      </div>
      <p className="mt-2 text-sm text-secondary">{driftSentence(drift, formatMoney)}</p>
      {moved && (
        <p className="mt-1 text-xs text-muted">
          Flexible money for that paycheck: {formatMoney(planned.flexibleAmount)} planned, {formatMoney(current.flexibleAmount)}{" "}
          now.
        </p>
      )}
      <Link href="/plan-drift" className="mt-2 inline-block text-xs font-[600] text-brand hover:underline">
        See the full comparison
      </Link>
    </div>
  )
}
