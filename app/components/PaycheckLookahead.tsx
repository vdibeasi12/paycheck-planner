"use client"

import { useFormatCurrency } from "@/lib/i18n/formatCurrency"
import type { UpcomingCycleForecast } from "@/lib/planResilience"
import { WITH_CASH_HEADING, WITH_CASH_LABEL, periodStart } from "@/lib/paycheckLabels"
import { WITH_CASH_TONE } from "./paycheckTones"

function formatShortDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

/**
 * "Then what" -- Sep 4 2026, Vince: "if I have this much then how will I be
 * able to pay my mortgage Oct 1, car payment Sept 15, and personal loan
 * sept 22nd." Safe to Spend only ever answers for the very next paycheck by
 * design; this answers the rest without making anyone do the cycle-by-cycle
 * math by hand. Built on the same projection as Paycheck Shield
 * (lib/planResilience.ts's buildUpcomingForecast), so this never disagrees
 * with that page.
 *
 * Jan 2 2027 (audit Phase 3): each group used to be headed "Feb 12 paycheck"
 * even though the bills in it (due Jan 30 to Feb 12) come out before that
 * paycheck arrives, from the Jan 29 paycheck and the cash on hand. Each group
 * is now headed by its dates and says which paycheck pays it, and the
 * balance line says it's the balance once the next paycheck lands. Same
 * numbers as before; only the labels changed.
 */
export default function PaycheckLookahead({ forecast }: { forecast: UpcomingCycleForecast[] }) {
  const formatMoney = useFormatCurrency()
  if (forecast.length === 0) return null

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Then what</p>
      <p className="text-xs text-muted">The next few pay periods after the one above.</p>
      {forecast.map((f) => {
        const tone = WITH_CASH_TONE[f.verdict]
        return (
          <div key={f.date} className="rounded-xl border border-default bg-surface-alt px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-secondary">
                  {formatShortDate(periodStart(f.windowStart))} &ndash; {formatShortDate(f.date)}
                </p>
                <p className="text-xs text-muted">
                  Paid from your {formatShortDate(f.windowStart)} paycheck and the cash you have
                </p>
              </div>
              <span className={`shrink-0 text-xs font-semibold ${tone.text}`}>
                {WITH_CASH_HEADING}: {WITH_CASH_LABEL[f.verdict]}
              </span>
            </div>
            {f.items.length > 0 ? (
              <div className="mt-2 space-y-1">
                {f.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-xs text-muted">
                    <span>
                      {item.name} ({formatShortDate(item.occurrenceDate)})
                    </span>
                    <span>{formatMoney(item.amount)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-muted">No bills or debt payments due in these dates.</p>
            )}
            <div className="mt-2 flex justify-between border-t border-default pt-2 text-xs text-muted">
              <span>Projected once your {formatShortDate(f.date)} paycheck lands</span>
              <span className={f.runningBalance >= 0 ? "text-secondary" : "text-red-400"}>
                {formatMoney(f.runningBalance)}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
