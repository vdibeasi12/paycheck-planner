"use client"

// app/components/DebtStrategyRace.tsx
//
// Nov 29 2026 rebuild. This was an unfinished placeholder: for paying users
// it returned an empty <div> (with a "YOUR EXISTING SNOWBALL LOGIC" comment
// where the logic should have been), so the dashboard's "Snowball &
// Avalanche" card was a title over a blank box. Free users saw a lock that
// named a "Premium" plan that no longer exists.
//
// Now it runs the SAME engine as the Payoff Plan page (lib/payoffSimulate.ts,
// used by AmortizationSchedule.tsx) on the user's real debts with their
// current minimum payments and no extra payment, and shows both strategies
// side by side. Nothing is recomputed differently here.
//
// Avalanche here means highest interest rate first (avalancheCriterion
// "rate"), the standard definition and the one the features page describes.
// The Payoff Plan page lets the user switch criterion and currently starts
// on "balance", so its Avalanche figure can differ until they switch.
//
// Locked plans: the dashboard already wraps this card in a PaywallOverlay,
// so a locked plan gets a neutral placeholder here -- never the user's real
// numbers faded out behind the overlay, which would give the answer away.

import Link from "next/link"
import { canUseSnowball } from "@/lib/permissions"
import { simulate, monthLabel, strategiesTie, type Debt, type Sim } from "@/lib/payoffSimulate"
import { useFormatCurrency } from "@/lib/i18n/formatCurrency"

type DebtInput = {
  id: string
  name?: string | null
  balance?: number | string | null
  interest_rate?: number | string | null
  minimum_payment?: number | string | null
  debt_type?: string | null
  escrow_payment?: number | string | null
}

function duration(months: number): string {
  const y = Math.floor(months / 12)
  const m = months % 12
  const parts: string[] = []
  if (y > 0) parts.push(`${y} ${y === 1 ? "yr" : "yrs"}`)
  if (m > 0) parts.push(`${m} ${m === 1 ? "mo" : "mos"}`)
  return parts.join(" ") || "under a month"
}

function StrategyColumn({
  title,
  subtitle,
  sim,
  start,
  best,
}: {
  title: string
  subtitle: string
  sim: Sim
  start: Date
  best: boolean
}) {
  const money = useFormatCurrency()
  return (
    <div
      className={`rounded-xl border p-4 ${
        best ? "border-emerald-500/50 bg-emerald-500/10" : "border-default bg-surface-alt"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-primary">{title}</p>
        {best && (
          <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-black">
            Saves the most
          </span>
        )}
      </div>
      <p className="text-xs text-muted">{subtitle}</p>
      <p className="mt-3 text-2xl font-bold text-primary">{monthLabel(start, sim.months - 1)}</p>
      <p className="text-sm text-secondary">{`Debt-free in ${duration(sim.months)}`}</p>
      <p className="mt-2 text-sm text-secondary">
        {"Total interest: "}
        <span className="font-semibold text-primary">{money(sim.totalInterest)}</span>
      </p>
    </div>
  )
}

export default function DebtStrategyRace({
  plan = "free",
  debts = [],
}: {
  plan?: string
  debts?: DebtInput[]
}) {
  // Uses the currency the user picked in the app, like every other card.
  const money = useFormatCurrency()
  if (!canUseSnowball(plan)) {
    return (
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
        {["Snowball", "Avalanche"].map((t) => (
          <div key={t} className="rounded-xl border border-default bg-surface-alt p-4">
            <p className="font-semibold text-primary">{t}</p>
            <div className="mt-3 h-7 w-32 rounded bg-white/10" />
            <div className="mt-2 h-4 w-40 rounded bg-white/10" />
            <div className="mt-2 h-4 w-28 rounded bg-white/10" />
          </div>
        ))}
      </div>
    )
  }

  const active: Debt[] = debts
    .map((d) => ({
      id: d.id,
      name: d.name || "Debt",
      balance: Number(d.balance) || 0,
      interest_rate: Number(d.interest_rate) || 0,
      minimum_payment: Number(d.minimum_payment) || 0,
      debt_type: d.debt_type ?? null,
      escrow_payment: d.escrow_payment == null ? null : Number(d.escrow_payment) || 0,
    }))
    .filter((d) => d.balance > 0)

  if (active.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-secondary">Add a debt to see how fast each strategy gets you debt-free.</p>
        <Link
          href="/bills-debts"
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-400"
        >
          Add a debt
        </Link>
      </div>
    )
  }

  const start = new Date()
  const snowball = simulate(active, "snowball", 0, start, "rate")
  const avalanche = simulate(active, "avalanche", 0, start, "rate")

  if (snowball.nonAmortizing || avalanche.nonAmortizing || snowball.capped || avalanche.capped || snowball.months === 0) {
    return (
      <div className="space-y-3">
        <p className="text-secondary">
          At your current minimum payments, at least one debt never gets paid off -- the payment does not
          cover the interest. The Payoff Plan shows which one and how much extra fixes it.
        </p>
        <Link href="/amortization" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300">
          Open your Payoff Plan
        </Link>
      </div>
    )
  }

  const tie = strategiesTie(active, "rate")
  const savings = Math.round((snowball.totalInterest - avalanche.totalInterest) * 100) / 100
  const avalancheBest = !tie && savings > 0
  const snowballBest = !tie && savings < 0

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <StrategyColumn
          title="Snowball"
          subtitle="Smallest balance first"
          sim={snowball}
          start={start}
          best={snowballBest}
        />
        <StrategyColumn
          title="Avalanche"
          subtitle="Highest interest rate first"
          sim={avalanche}
          start={start}
          best={avalancheBest}
        />
      </div>
      <p className="text-sm text-secondary">
        {tie
          ? "Your debts line up the same way under both strategies, so they finish identically."
          : avalancheBest
            ? `Avalanche saves ${money(savings)} in interest. Snowball clears your smallest debt first, which some people find easier to stick with.`
            : snowballBest
              ? `Snowball saves ${money(-savings)} in interest with your current payments.`
              : "Both strategies cost the same in interest with your current payments."}
        {" Based on your minimum payments with nothing extra. "}
        <Link href="/amortization" className="font-semibold text-emerald-400 hover:text-emerald-300">
          Try adding extra in your Payoff Plan
        </Link>
      </p>
    </div>
  )
}
