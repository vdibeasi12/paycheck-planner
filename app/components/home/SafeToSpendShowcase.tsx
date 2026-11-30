'use client'

import Link from 'next/link'
import { Wallet, ShieldCheck, CheckCircle2, AlertTriangle, XCircle, ArrowRight } from 'lucide-react'
import { formatUsd, type HomeSample } from '@/lib/homeSample'
import { trackCta } from '@/lib/trackClient'

// Nov 30 2026 (Phase 2 of the product audit). The two features that most set
// Paycheck Planner apart -- Safe to Spend and Paycheck Shield -- were never
// shown on the homepage. This section shows both, and every number in it is
// the output of the app's own engines (lib/safeToSpend.ts and
// lib/planResilience.ts, via lib/homeSample.ts) for the same sample household
// the hero shows: the same $570, the same tightest day, the same verdicts the
// real Safe to Spend and Paycheck Shield pages would give that household.

const VERDICT = {
  survives: { label: 'Survives', className: 'text-green-400', Icon: CheckCircle2 },
  tight: { label: 'Tight', className: 'text-amber-400', Icon: AlertTriangle },
  breaks: { label: 'Plan breaks', className: 'text-red-400', Icon: XCircle },
} as const

const RATING_CLASS = { Strong: 'text-green-400', OK: 'text-amber-400', Vulnerable: 'text-red-400' } as const

export default function SafeToSpendShowcase({
  eyebrow,
  heading,
  desc,
  sample,
}: {
  eyebrow: string
  heading: string
  desc: string
  sample: HomeSample
}) {
  const { sts, shield } = sample
  return (
    <section className="relative z-10 max-w-6xl mx-auto px-6 py-24 md:py-32">
      <div className="text-center max-w-2xl mx-auto mb-14 md:mb-16">
        <div className="text-sm font-bold uppercase tracking-wider text-green-500 mb-4">{eyebrow}</div>
        <h2 className="text-[34px] md:text-[50px] font-extrabold leading-[1.05] mb-5">{heading}</h2>
        <p className="text-gray-300 text-lg md:text-xl leading-relaxed">{desc}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
        {/* Safe to Spend: the number, then exactly how the app got there. */}
        <div className="min-w-0 rounded-[28px] border border-white/10 bg-[#0b1220] p-5 sm:p-8 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-green-400">
            <Wallet size={16} /> Safe to Spend
          </div>
          <div className="mt-3 text-[56px] sm:text-[64px] leading-none font-extrabold tabular-nums text-green-400">
            {formatUsd(sample.safeToSpend)}
          </div>
          <p className="mt-2 text-sm text-gray-400">
            What you can spend before your next paycheck on {sts.nextPaydayAfterLabel}, with every bill and payment
            still covered.
          </p>

          <ol className="mt-6 divide-y divide-white/5 rounded-xl border border-white/10 bg-white/[0.02] text-xs sm:text-sm">
            {sts.events.map((e, i) => (
              <li
                key={i}
                className={`flex items-center gap-2 sm:gap-3 px-3 sm:px-3.5 py-2 ${e.lowest ? 'bg-amber-400/10' : ''}`}
              >
                {/* "Sat, Dec 5" on wider screens, "Dec 5" on a phone. */}
                <span className="w-11 sm:w-[86px] shrink-0 text-[11px] sm:text-xs text-gray-500 tabular-nums">
                  <span className="hidden sm:inline">{e.dateLabel.split(', ')[0]}, </span>
                  {e.dateLabel.split(', ')[1] ?? e.dateLabel}
                </span>
                <span className="min-w-0 flex-1 truncate text-gray-200">
                  {e.name}
                  {e.lowest && (
                    <span className="ml-2 hidden sm:inline rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">
                      Tightest day
                    </span>
                  )}
                </span>
                <span className={`w-[52px] sm:w-16 shrink-0 text-right tabular-nums ${e.delta > 0 ? 'text-green-400' : 'text-gray-400'}`}>
                  {e.delta > 0 ? '+' : '\u2212'}
                  {formatUsd(Math.abs(e.delta))}
                </span>
                <span className="w-[52px] sm:w-16 shrink-0 text-right font-semibold tabular-nums text-white">{formatUsd(e.balanceAfter)}</span>
              </li>
            ))}
          </ol>
          {sts.lowestName && sts.lowestDateLabel && (
            <p className="mt-4 text-sm text-gray-400">
              Your balance bottoms out at {formatUsd(sample.safeToSpend)} on {sts.lowestDateLabel}, after the {sts.lowestName}{' '}
              payment. Spend more than that before payday and a payment comes up short.
            </p>
          )}
        </div>

        {/* Paycheck Shield: the plan, stress-tested against real life. */}
        <div className="min-w-0 rounded-[28px] border border-white/10 bg-[#0b1220] p-5 sm:p-8 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <ShieldCheck size={16} /> Paycheck Shield
          </div>
          <div className="mt-3 flex items-end gap-3">
            <span className="text-[56px] sm:text-[64px] leading-none font-extrabold tabular-nums text-white">{shield.score}</span>
            <span className="pb-2 text-sm text-gray-500">/ 100</span>
            <span className={`pb-2 text-sm font-bold uppercase tracking-wide ${RATING_CLASS[shield.rating]}`}>{shield.rating}</span>
          </div>
          <p className="mt-2 text-sm text-gray-400">
            How well the plan holds up when real life happens, tested across the next few paychecks.
          </p>

          <ul className="mt-6 divide-y divide-white/5 rounded-xl border border-white/10 bg-white/[0.02] text-sm">
            {shield.scenarios.map((s) => {
              const v = VERDICT[s.verdict]
              return (
                <li key={s.label} className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <span className="text-gray-200">{s.label}</span>
                  <span className={`flex shrink-0 items-center gap-1.5 font-semibold ${v.className}`}>
                    <v.Icon size={15} /> {v.label}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 text-sm text-gray-400">
            You see which surprise would break the plan while there is still time to build a cushion, not after a
            payment bounces.
          </p>
        </div>
      </div>

      <div className="mt-10 text-center">
        <Link
          href="/signup"
          onClick={() => trackCta('get_started_safe_to_spend')}
          className="inline-flex items-center gap-2 rounded-xl bg-green-500 px-7 py-4 text-[16px] font-bold text-black transition hover:bg-green-600"
        >
          See your own Safe to Spend <ArrowRight size={18} />
        </Link>
        <p className="mt-3 text-sm text-gray-500">Free on every plan. Sample household shown above.</p>
      </div>
    </section>
  )
}
