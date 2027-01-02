"use client"

import { MessageCircle, ArrowRight } from "lucide-react"
import { useFormatCurrency } from "@/lib/i18n/formatCurrency"
import type { PaycheckTalkNarrative } from "@/lib/paycheckCapacity"
import type { ScenarioVerdict } from "@/lib/planResilience"
import { ALONE_HEADING, ALONE_LABEL, WITH_CASH_HEADING, WITH_CASH_LABEL } from "@/lib/paycheckLabels"
import { ALONE_TONE, WITH_CASH_TONE } from "./paycheckTones"

type Props = {
  narrative: PaycheckTalkNarrative
  // Jan 2 2027 (audit Phase 3): the same two labels Paycheck Shield uses.
  // withCash is planResilience.ts's cycleVerdict for this same paycheck.
  withCash?: { verdict: ScenarioVerdict; balanceAfter: number } | null
}

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric" })
}

/**
 * "If This Paycheck Could Talk" -- a narrative read of lib/paycheckCapacity.ts's
 * comparison between the soonest upcoming paycheck and the one after it.
 * Sits on the Dashboard, next to Safe-to-Spend/What-If, since those answer
 * "what can I spend today" and this answers a different question: "which of
 * my paychecks actually has room."
 */
export default function PaycheckTalkCard({ narrative, withCash }: Props) {
  const formatMoney = useFormatCurrency()
  const { thisCycle, nextCycle, headline, detail, recommendation } = narrative
  const style = ALONE_TONE[thisCycle.level]

  return (
    <div className="rounded-2xl border border-gray-700 bg-[#0b1220] p-6 space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500/15 border border-indigo-500/30">
          <MessageCircle size={20} className="text-indigo-400" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-white">If This Paycheck Could Talk</h2>
          {/* Jan 2 2027 (audit): this card reads the paycheck on its own, so
              it can say "very tight" right under a healthy Safe to Spend that
              also counts the cash already in checking. Say which view it is. */}
          <p className="text-sm text-gray-400">Your {formatDate(thisCycle.date)} paycheck, in plain English.</p>
        </div>
      </div>

      <div>
        <p className="text-white font-medium">{headline}</p>
        <p className="mt-1 text-sm text-gray-400">{detail}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-gray-700 px-3 py-2">
            <p className="text-xs text-gray-500">{ALONE_HEADING}</p>
            <p className={`mt-0.5 flex items-center gap-1.5 text-sm font-semibold ${style.text}`}>
              <span className={`h-2 w-2 rounded-full ${style.dot}`} />
              {ALONE_LABEL[thisCycle.level]} &middot; {thisCycle.capacityPct}%
            </p>
            <p className="mt-0.5 text-xs text-gray-500">
              {formatMoney(thisCycle.cushion)} of {formatMoney(thisCycle.amount)} left after this period&apos;s bills
            </p>
          </div>
          {withCash && (
            <div className="rounded-lg border border-gray-700 px-3 py-2">
              <p className="text-xs text-gray-500">{WITH_CASH_HEADING}</p>
              <p className={`mt-0.5 flex items-center gap-1.5 text-sm font-semibold ${WITH_CASH_TONE[withCash.verdict].text}`}>
                <span className={`h-2 w-2 rounded-full ${WITH_CASH_TONE[withCash.verdict].dot}`} />
                {WITH_CASH_LABEL[withCash.verdict]}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                {formatMoney(withCash.balanceAfter)} projected in checking once it lands
              </p>
            </div>
          )}
        </div>
      </div>

      {nextCycle && (
        <div className="flex items-center gap-2 text-xs text-gray-500 border-t border-gray-800 pt-3">
          <span>{formatDate(thisCycle.date)}: {thisCycle.capacityPct}% capacity</span>
          <ArrowRight size={12} />
          <span>{formatDate(nextCycle.date)}: {nextCycle.capacityPct}% capacity</span>
        </div>
      )}

      {recommendation && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-300">Recommendation</h3>
          <p className="mt-1 text-sm text-white">
            {recommendation.kind === "defer_to_next" ? (
              <>
                Don&apos;t make additional debt payments from this paycheck. Your{" "}
                {formatDate(recommendation.targetDate)} paycheck has {formatMoney(recommendation.amountGap)} more
                available capacity.
              </>
            ) : (
              <>
                Your {formatDate(recommendation.targetDate)} paycheck will be tighter, with{" "}
                {formatMoney(recommendation.amountGap)} less room. If you&apos;re able, this is a good paycheck to
                get ahead on an extra payment instead.
              </>
            )}
          </p>
        </div>
      )}
    </div>
  )
}
