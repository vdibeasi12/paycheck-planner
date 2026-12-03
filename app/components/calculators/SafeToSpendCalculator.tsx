"use client"

// app/components/calculators/SafeToSpendCalculator.tsx
//
// Dec 2 2026. The free, no-signup version of the app's Safe to Spend number.
// All the math is the app's own engine, reached through
// lib/publicSafeToSpend.ts -- this component only collects the inputs and
// shows the answer the same way the in-app Simple card does
// (app/components/SimpleSafeToSpendCard.tsx): one number, one sentence, and a
// three-line breakdown that adds up to the number.

import { useMemo, useState } from "react"
import Link from "next/link"
import { Plus, Trash2, Wallet } from "lucide-react"
import { computePublicSafeToSpend, type PublicPayFrequency } from "@/lib/publicSafeToSpend"

type BillRow = { name: string; amount: string; dueDay: string }

function money(n: number): string {
  if (!isFinite(n)) return "--"
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" })
}

function longDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric" })
}

const inputClass =
  "w-full rounded-lg border border-gray-700 bg-[#020617] px-3 py-2 text-white outline-none focus:border-emerald-400"

const STARTER_BILLS: BillRow[] = [
  { name: "", amount: "", dueDay: "" },
  { name: "", amount: "", dueDay: "" },
  { name: "", amount: "", dueDay: "" },
]

const PLACEHOLDERS = [
  { name: "Rent", amount: "1200", dueDay: "1" },
  { name: "Car payment", amount: "350", dueDay: "10" },
  { name: "Phone", amount: "80", dueDay: "18" },
]

export default function SafeToSpendCalculator() {
  const [balance, setBalance] = useState("")
  const [paycheck, setPaycheck] = useState("")
  const [frequency, setFrequency] = useState<PublicPayFrequency>("biweekly")
  const [nextPayday, setNextPayday] = useState("")
  const [dayA, setDayA] = useState("1")
  const [dayB, setDayB] = useState("15")
  const [bills, setBills] = useState<BillRow[]>(STARTER_BILLS)

  const ready =
    balance.trim() !== "" &&
    (parseFloat(paycheck) || 0) > 0 &&
    (frequency === "semimonthly" ? true : nextPayday !== "")

  const result = useMemo(() => {
    if (!ready) return null
    return computePublicSafeToSpend({
      balance: parseFloat(balance) || 0,
      paycheck: parseFloat(paycheck) || 0,
      frequency,
      nextPayday,
      semimonthlyDays: [parseInt(dayA, 10) || 1, parseInt(dayB, 10) || 15],
      bills: bills.map((b) => ({ name: b.name, amount: parseFloat(b.amount) || 0, dueDay: parseInt(b.dueDay, 10) || 0 })),
    })
  }, [ready, balance, paycheck, frequency, nextPayday, dayA, dayB, bills])

  function updateBill(i: number, patch: Partial<BillRow>) {
    setBills((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }

  const safe = result?.safeToSpend ?? 0
  const positive = safe > 0
  const settled = result?.timeline?.assumedSettled ?? []

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-700 bg-[#0f172a] p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-300">Checking balance right now</span>
            <input type="number" min="0" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="900" className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-gray-300">Take-home pay per paycheck</span>
            <input type="number" min="0" value={paycheck} onChange={(e) => setPaycheck(e.target.value)} placeholder="1650" className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-gray-300">How often you&apos;re paid</span>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as PublicPayFrequency)} className={inputClass}>
              <option value="weekly">Every week</option>
              <option value="biweekly">Every 2 weeks</option>
              <option value="semimonthly">Twice a month (like the 1st and 15th)</option>
              <option value="monthly">Once a month</option>
            </select>
          </label>
          {frequency === "semimonthly" ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-sm text-gray-300">First payday</span>
                <input type="number" min="1" max="31" value={dayA} onChange={(e) => setDayA(e.target.value)} className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-gray-300">Second payday</span>
                <input type="number" min="1" max="31" value={dayB} onChange={(e) => setDayB(e.target.value)} className={inputClass} />
              </label>
            </div>
          ) : (
            <label className="block">
              <span className="mb-1 block text-sm text-gray-300">Next payday</span>
              <input type="date" value={nextPayday} onChange={(e) => setNextPayday(e.target.value)} className={inputClass} />
            </label>
          )}
        </div>

        <div className="mt-6">
          <p className="text-sm font-semibold text-white">Bills and minimum payments</p>
          <p className="mt-1 text-xs text-gray-400">Anything that comes out of checking every month. Day of the month it&apos;s due.</p>
          <div className="mt-3 hidden grid-cols-[minmax(0,1fr)_6.5rem_4.5rem_2rem] gap-2 text-xs text-gray-500 sm:grid">
            <span>Name</span>
            <span>Amount</span>
            <span>Due day</span>
            <span />
          </div>
          <div className="mt-3 space-y-3 sm:mt-1 sm:space-y-2">
            {bills.map((b, i) => (
              // On a phone the name gets its own line; amount, due day and
              // remove sit underneath. From sm up it is one row.
              <div
                key={i}
                className="grid grid-cols-[minmax(0,1fr)_5rem_2rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_6.5rem_4.5rem_2rem]"
              >
                <input
                  aria-label={`Bill ${i + 1} name`}
                  value={b.name}
                  onChange={(e) => updateBill(i, { name: e.target.value })}
                  placeholder={PLACEHOLDERS[i]?.name ?? "Bill"}
                  className={`${inputClass} col-span-3 sm:col-span-1`}
                />
                <input
                  aria-label={`Bill ${i + 1} amount`}
                  type="number"
                  min="0"
                  value={b.amount}
                  onChange={(e) => updateBill(i, { amount: e.target.value })}
                  placeholder={`$${PLACEHOLDERS[i]?.amount ?? "100"}`}
                  className={inputClass}
                />
                <input
                  aria-label={`Bill ${i + 1} due day`}
                  type="number"
                  min="1"
                  max="31"
                  value={b.dueDay}
                  onChange={(e) => updateBill(i, { dueDay: e.target.value })}
                  placeholder={`Day ${PLACEHOLDERS[i]?.dueDay ?? "1"}`}
                  className={inputClass}
                />
                <button
                  type="button"
                  aria-label={`Remove bill ${i + 1}`}
                  onClick={() => setBills((rows) => rows.filter((_, idx) => idx !== i))}
                  className="flex h-9 w-8 items-center justify-center rounded-lg text-gray-500 hover:text-red-300"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setBills((rows) => [...rows, { name: "", amount: "", dueDay: "" }])}
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-400 hover:text-emerald-300"
          >
            <Plus size={16} /> Add a bill
          </button>
        </div>
      </div>

      {!result ? (
        <div className="rounded-2xl border border-gray-800 bg-[#0f172a] p-6 text-sm text-gray-400">
          Enter your balance, your paycheck and your next payday to see what&apos;s safe to spend.
        </div>
      ) : !result.hasIncome || result.missingPayDate || !result.nextPaycheckDate ? (
        <div className="rounded-2xl border border-gray-800 bg-[#0f172a] p-6 text-sm text-gray-400">
          Check your payday -- we couldn&apos;t place your next paycheck on the calendar.
        </div>
      ) : (
        <div
          className={`rounded-2xl border p-6 ${positive ? "border-emerald-500/30 bg-emerald-500/10" : "border-red-500/30 bg-red-500/10"}`}
        >
          <div className="flex items-center gap-2">
            <Wallet size={18} className="text-emerald-400" />
            <p className="text-sm font-medium uppercase tracking-wide text-gray-300">Safe to spend</p>
          </div>
          <p className={`mt-1 text-5xl font-bold ${positive ? "text-white" : "text-red-300"}`}>{money(Math.max(0, safe))}</p>
          {positive ? (
            <p className="mt-2 text-gray-300">
              Spend up to this and every bill still clears on time
              {result.lowestDate ? <> -- your tightest day is {longDate(result.lowestDate)}</> : null}.
            </p>
          ) : (
            <p className="mt-2 text-red-200">
              Nothing is free to spend right now. You come up <span className="font-semibold">{money(Math.abs(safe))}</span> short
              {result.lowestDate ? <> on {longDate(result.lowestDate)}</> : null} -- that&apos;s the gap to close before then.
            </p>
          )}

          <div className="mt-5 space-y-1 rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
            <div className="flex justify-between text-gray-300">
              <span>Balance today</span>
              <span>{money(result.startingCash)}</span>
            </div>
            <div className="flex justify-between text-gray-300">
              <span>+ Paychecks{result.lowestDate ? ` through ${longDate(result.lowestDate)}` : ""}</span>
              <span>{money(result.incomeThroughLowest)}</span>
            </div>
            <div className="flex justify-between text-gray-300">
              <span>- Bills{result.lowestDate ? ` through ${longDate(result.lowestDate)}` : ""}</span>
              <span>{money(result.outflowThroughLowest)}</span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-2 font-semibold text-white">
              <span>Safe to spend</span>
              <span>{money(safe)}</span>
            </div>
          </div>

          {settled.length > 0 && (
            <p className="mt-3 text-xs text-gray-400">
              Already counted as paid because they were due on or before today:{" "}
              {settled.map((s) => s.name).join(", ")}. If one of them hasn&apos;t come out yet, lower your balance by that amount.
            </p>
          )}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link
              href="/signup?utm_source=calculator&utm_medium=safe-to-spend"
              className="inline-block rounded-lg bg-emerald-500 px-5 py-2 text-center text-sm font-semibold text-black hover:bg-emerald-400"
            >
              Save this and update it every payday -- free
            </Link>
            <span className="text-xs text-gray-400">Paycheck Planner keeps this number current as bills and paychecks land.</span>
          </div>
        </div>
      )}

      <p className="text-xs text-gray-500">
        Looks about two months ahead. Bills are treated as monthly on the day you enter. When a bill and a paycheck land on the same
        day, the bill is counted first, so this never overstates what&apos;s safe.
      </p>
    </div>
  )
}
