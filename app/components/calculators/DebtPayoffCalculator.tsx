"use client"

import { useState } from "react"
import { simulateDebtPayoff } from "@/lib/debtPayoffSimple"
import ShareResultButton from "@/app/components/calculators/ShareResultButton"
import { debtPayoffCard, monthKey, parseMonthKey, shareQuery } from "@/lib/shareCards"

function money(n: number): string {
  if (!isFinite(n)) return "--"
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" })
}

// Dec 2 2026: the simulation moved to lib/debtPayoffSimple.ts so the share
// card (app/api/share-card) can recompute the exact same answer.
const simulate = simulateDebtPayoff

export default function DebtPayoffCalculator() {
  const [balance, setBalance] = useState("")
  const [apr, setApr] = useState("")
  const [payment, setPayment] = useState("")

  const result = simulate(parseFloat(balance) || 0, parseFloat(apr) || 0, parseFloat(payment) || 0)
  const years = Math.floor(result.months / 12)
  const remMonths = result.months % 12

  // Dec 2 2026: shareable result card. Built from the raw inputs with the
  // same functions the image route uses, so the two always match.
  const startKey = monthKey(new Date())
  const shareValues = {
    balance: parseFloat(balance) || 0,
    apr: parseFloat(apr) || 0,
    payment: parseFloat(payment) || 0,
  }
  const shareCard = debtPayoffCard({ ...shareValues, start: parseMonthKey(startKey)! })
  const shareQ = shareQuery("debt-payoff", { ...shareValues, start: startKey })

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-700 bg-[#0f172a] p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-300">Current balance</span>
            <input
              type="number"
              min="0"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="5000"
              className="w-full rounded-lg border border-gray-700 bg-[#020617] px-3 py-2 text-white outline-none focus:border-emerald-400"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-gray-300">Interest rate (APR %)</span>
            <input
              type="number"
              min="0"
              value={apr}
              onChange={(e) => setApr(e.target.value)}
              placeholder="22.9"
              className="w-full rounded-lg border border-gray-700 bg-[#020617] px-3 py-2 text-white outline-none focus:border-emerald-400"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-gray-300">Monthly payment</span>
            <input
              type="number"
              min="0"
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
              placeholder="200"
              className="w-full rounded-lg border border-gray-700 bg-[#020617] px-3 py-2 text-white outline-none focus:border-emerald-400"
            />
          </label>
        </div>
      </div>

      {result.neverPaysOff ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6">
          <p className="font-semibold text-white">This payment won't pay off the balance</p>
          <p className="mt-1 text-sm text-gray-400">
            At this interest rate, your monthly payment doesn't even cover the interest that
            accrues each month -- the balance will grow, not shrink. You'll need a higher payment.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6">
          <p className="text-sm text-gray-300">Time to pay off</p>
          <p className="text-4xl font-bold text-white">
            {years > 0 ? `${years}y ` : ""}
            {remMonths}mo
          </p>
          <p className="mt-2 text-sm text-gray-400">Total interest paid: {money(result.totalInterest)}</p>
          <p className="text-sm text-gray-400">Total paid: {money(result.totalPaid)}</p>
          {shareCard && (
            <div className="mt-4">
              <ShareResultButton card={shareCard} query={shareQ} />
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-gray-500">
        Assumes a fixed monthly payment and a fixed interest rate with no new charges. Real credit
        card minimums shrink as the balance drops, which stretches payoff time further than a fixed
        payment.
      </p>
    </div>
  )
}
