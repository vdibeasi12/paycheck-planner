"use client"

import type { ReactNode } from "react"
import { Landmark, CreditCard, CalendarClock, TrendingDown } from "lucide-react"
import InfoHint from "./InfoHint"
import { useFormatCurrency } from "@/lib/i18n/formatCurrency"

type Props = {
  netWorth: number
  totalDebt: number
  monthlyPayments: number
  percentPaid: number
}

// Nov 29 2026 (Vince: "give it color that will attract more people and make
// it look fun and easy to use"): each tile gets its own color so the four
// numbers are told apart at a glance -- sky, rose, violet, amber. Tints and
// the icon chip are translucent, so the same classes read well on the dark
// navy canvas and on the light canvas (the light-mode layer in
// app/globals.css deepens the -400 icon colors for contrast on white).
// Full class strings are written out literally so Tailwind keeps them.
const TONES = {
  sky: {
    tile: "border-sky-500/25 from-sky-500/15 to-sky-500/[0.03]",
    chip: "bg-sky-500/15 text-sky-400",
    bar: "bg-sky-500",
  },
  rose: {
    tile: "border-rose-500/25 from-rose-500/15 to-rose-500/[0.03]",
    chip: "bg-rose-500/15 text-rose-400",
    bar: "bg-rose-500",
  },
  violet: {
    tile: "border-violet-500/25 from-violet-500/15 to-violet-500/[0.03]",
    chip: "bg-violet-500/15 text-violet-400",
    bar: "bg-violet-500",
  },
  amber: {
    tile: "border-amber-500/25 from-amber-500/15 to-amber-500/[0.03]",
    chip: "bg-amber-500/15 text-amber-400",
    bar: "bg-amber-500",
  },
} as const

type Tone = keyof typeof TONES

export default function SummaryCards({
  netWorth,
  totalDebt,
  monthlyPayments,
  percentPaid,
}: Props) {
  const formatMoney = useFormatCurrency()
  const pct = Math.max(0, Math.min(100, percentPaid))
  return (
    // Two columns until lg: with the 16rem sidebar showing from md up, four
    // columns at tablet width left each tile ~110px, too narrow for a
    // dollar amount, and the numbers pushed the page wider than the screen.
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

      <Card
        tone="sky"
        icon={<Landmark size={18} />}
        label="Net Worth"
        value={formatMoney(netWorth)}
        hint="The checking and savings balances you have entered (or your linked bank balances, if you have not entered any) minus everything you owe."
      />

      <Card
        tone="rose"
        icon={<CreditCard size={18} />}
        label="Total Debt"
        value={formatMoney(totalDebt)}
        hint="The combined balance across every debt you've added. Watch this shrink as you pay things down."
      />

      <Card
        tone="violet"
        icon={<CalendarClock size={18} />}
        label="Monthly Payments"
        value={formatMoney(monthlyPayments)}
        hint="The total of the minimum payments due across all your debts each month."
      />

      <Card
        tone="amber"
        icon={<TrendingDown size={18} />}
        label="Debt Progress"
        value={`${pct.toFixed(0)}%`}
        progress={pct}
        hint="How much of your starting debt you've paid off so far. Hits 100% when you're debt-free."
      />

    </div>
  )
}

function Card({
  tone,
  icon,
  label,
  value,
  hint,
  progress,
}: {
  tone: Tone
  icon: ReactNode
  label: string
  value: string
  hint?: string
  progress?: number
}) {
  const t = TONES[tone]
  return (
    <div
      className={`min-w-0 rounded-2xl border bg-surface bg-gradient-to-br p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${t.tile}`}
    >
      <div className="flex items-center gap-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.chip}`}>
          {icon}
        </span>
        <p className="min-w-0 text-sm font-medium text-secondary">{label}</p>
        {hint && <InfoHint text={hint} label={`About ${label}`} />}
      </div>
      <p className="mt-3 break-words text-2xl font-bold tabular-nums text-primary">{value}</p>
      {progress !== undefined && (
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-500/15"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
        >
          <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  )
}
