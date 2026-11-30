"use client"

// app/welcome/page.tsx
//
// Nov 29 2026. Guided first-time setup. A new account used to land on a
// dashboard of $0 cards and "add something" messages with no clear first
// step. This asks for the three things Safe to Spend needs -- the paycheck,
// today's checking balance and the main bills -- then sends the user to
// /safe-to-spend to see their number.
//
// It writes exactly the rows the regular screens write (same tables, same
// columns as app/income/page.tsx, app/bills-debts/page.tsx and
// CashBalanceEditor), so nothing downstream can tell setup data from data
// entered by hand. Every write checks the returned `error`: a Supabase
// write that fails resolves normally with the error in the payload, it does
// not throw.

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Check, Plus, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabase/client"
import { toISODate } from "@/lib/paycheckCycles"
import { checkAchievementsAndCelebrate } from "@/lib/checkAchievements"

type Frequency = "weekly" | "biweekly" | "monthly"

const FREQUENCY_OPTIONS: { value: Frequency; label: string; hint: string }[] = [
  { value: "weekly", label: "Every week", hint: "52 paychecks a year" },
  { value: "biweekly", label: "Every 2 weeks", hint: "26 paychecks a year" },
  { value: "monthly", label: "Once a month", hint: "12 paychecks a year" },
]

const BILL_SUGGESTIONS = ["Rent or mortgage", "Car payment", "Phone", "Electric", "Internet", "Car insurance"]

type BillRow = { name: string; amount: string; dueDay: string }

const emptyBill = (name = ""): BillRow => ({ name, amount: "", dueDay: "" })

const inputClass =
  "w-full rounded-lg border border-default bg-canvas px-3 py-2.5 text-primary placeholder:text-muted focus:border-emerald-500 focus:outline-none"

export default function WelcomePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState<1 | 2>(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // What the user already has, so setup never creates duplicates.
  const [hasIncome, setHasIncome] = useState(false)
  const [hasBills, setHasBills] = useState(false)
  const [checkingId, setCheckingId] = useState<string | null>(null)

  // Step 1
  const [payAmount, setPayAmount] = useState("")
  const [frequency, setFrequency] = useState<Frequency>("biweekly")
  const [nextPayDate, setNextPayDate] = useState("")
  const [checkingBalance, setCheckingBalance] = useState("")

  // Step 2
  const [bills, setBills] = useState<BillRow[]>([emptyBill()])

  const todayISO = toISODate(new Date())

  useEffect(() => {
    let active = true
    ;(async () => {
      const { data: auth } = await supabase.auth.getUser()
      const user = auth.user
      if (!user) {
        router.replace("/login?redirectTo=/welcome")
        return
      }
      const [incomeRes, billsRes, cashRes] = await Promise.all([
        supabase.from("income").select("id, income_type").eq("user_id", user.id),
        supabase.from("bills").select("id").eq("user_id", user.id).limit(1),
        supabase.from("cash_accounts").select("id, kind").eq("user_id", user.id),
      ])
      if (!active) return
      if (incomeRes.error || billsRes.error || cashRes.error) {
        setError("We could not load your account. Refresh the page to try again.")
        setLoading(false)
        return
      }
      const realIncome = (incomeRes.data || []).filter((i) => i.income_type !== "transfer")
      const checking = (cashRes.data || []).find((c) => c.kind === "checking")
      setHasIncome(realIncome.length > 0)
      setHasBills((billsRes.data || []).length > 0)
      setCheckingId(checking?.id ?? null)
      if (realIncome.length > 0) setStep(2)
      setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [router])

  async function savePaycheck() {
    setError(null)
    const amount = Number(payAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter the take-home amount of one paycheck.")
      return
    }
    if (!nextPayDate || nextPayDate < todayISO) {
      setError("Pick your next payday (today or later).")
      return
    }
    const balance = Number(checkingBalance)
    if (!checkingId && (checkingBalance.trim() === "" || !Number.isFinite(balance))) {
      setError("Enter what your checking account has right now. It can be 0.")
      return
    }

    setBusy(true)
    try {
      const { data: auth } = await supabase.auth.getUser()
      const user = auth.user
      if (!user) throw new Error("You appear to be signed out. Sign in and try again.")

      let accountId = checkingId
      if (!accountId) {
        const { data: acct, error: acctErr } = await supabase
          .from("cash_accounts")
          .insert({
            user_id: user.id,
            kind: "checking",
            name: "Checking",
            balance,
            balance_as_of: todayISO,
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single()
        if (acctErr || !acct) throw new Error(acctErr?.message || "Could not save your checking balance.")
        accountId = acct.id
        setCheckingId(acct.id)
      }

      const { error: incErr } = await supabase.from("income").insert({
        user_id: user.id,
        name: "Paycheck",
        amount,
        frequency,
        income_type: null,
        next_pay_date: nextPayDate,
        details: null,
        cash_account_id: accountId,
      })
      if (incErr) throw new Error(incErr.message || "Could not save your paycheck.")

      setHasIncome(true)
      void checkAchievementsAndCelebrate()
      setStep(2)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  function updateBill(i: number, field: keyof BillRow, value: string) {
    setBills((rows) => rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)))
  }

  function addSuggestion(name: string) {
    setBills((rows) => {
      const blank = rows.findIndex((r) => !r.name && !r.amount && !r.dueDay)
      if (blank >= 0) return rows.map((r, idx) => (idx === blank ? { ...r, name } : r))
      return [...rows, emptyBill(name)]
    })
  }

  async function saveBills() {
    setError(null)
    const filled = bills.filter((b) => b.name.trim() || b.amount || b.dueDay)
    for (const b of filled) {
      const amount = Number(b.amount)
      const day = Number(b.dueDay)
      if (!b.name.trim()) return setError("Every bill needs a name.")
      if (!Number.isFinite(amount) || amount <= 0) return setError(`Enter an amount for "${b.name.trim()}".`)
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        return setError(`Enter the day of the month "${b.name.trim()}" is due (1 to 31).`)
      }
    }
    if (filled.length === 0) {
      finish()
      return
    }

    setBusy(true)
    try {
      const { data: auth } = await supabase.auth.getUser()
      const user = auth.user
      if (!user) throw new Error("You appear to be signed out. Sign in and try again.")
      const { error: billErr } = await supabase.from("bills").insert(
        filled.map((b) => ({
          user_id: user.id,
          name: b.name.trim(),
          amount: Number(b.amount),
          due_date: Number(b.dueDay),
          frequency: "monthly",
          bimonthly_parity: null,
          category: null,
          cash_account_id: checkingId,
        }))
      )
      if (billErr) throw new Error(billErr.message || "Could not save your bills.")
      void checkAchievementsAndCelebrate()
      finish()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.")
      setBusy(false)
    }
  }

  function finish() {
    router.push("/safe-to-spend")
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center text-muted" role="status">
        Loading your setup...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-400">
        {`Step ${step} of 2`}
      </p>
      <div className="mt-2 flex gap-2" aria-hidden="true">
        <div className="h-1.5 flex-1 rounded-full bg-emerald-500" />
        <div className={`h-1.5 flex-1 rounded-full ${step === 2 ? "bg-emerald-500" : "bg-white/10"}`} />
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {step === 1 && (
        <section className="mt-6">
          <h1 className="text-3xl font-bold text-primary">Your paycheck</h1>
          <p className="mt-2 text-secondary">
            This is what Safe to Spend plans around. Use your take-home pay, the amount that actually lands in
            your account.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="pay-amount" className="mb-1.5 block text-sm font-medium text-primary">
                Take-home pay per paycheck
              </label>
              <input
                id="pay-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="e.g. 1650"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className={inputClass}
              />
            </div>

            <fieldset>
              <legend className="mb-1.5 block text-sm font-medium text-primary">How often you are paid</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {FREQUENCY_OPTIONS.map((f) => (
                  <label
                    key={f.value}
                    className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm transition ${
                      frequency === f.value
                        ? "border-emerald-500 bg-emerald-500/10 text-primary"
                        : "border-default text-secondary hover:border-emerald-500/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="frequency"
                      value={f.value}
                      checked={frequency === f.value}
                      onChange={() => setFrequency(f.value)}
                      className="sr-only"
                    />
                    <span className="block font-semibold">{f.label}</span>
                    <span className="block text-xs text-muted">{f.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="next-pay" className="mb-1.5 block text-sm font-medium text-primary">
                Your next payday
              </label>
              <input
                id="next-pay"
                type="date"
                min={todayISO}
                value={nextPayDate}
                onChange={(e) => setNextPayDate(e.target.value)}
                className={inputClass}
              />
            </div>

            {!checkingId && (
              <div>
                <label htmlFor="checking" className="mb-1.5 block text-sm font-medium text-primary">
                  What is in your checking account right now?
                </label>
                <input
                  id="checking"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  placeholder="e.g. 640.25"
                  value={checkingBalance}
                  onChange={(e) => setCheckingBalance(e.target.value)}
                  className={inputClass}
                />
                <p className="mt-1.5 text-xs text-muted">
                  Use the available balance your bank app shows today. You can update it any time.
                </p>
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={savePaycheck}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {busy ? "Saving..." : "Continue"} <ArrowRight size={16} />
            </button>
            <Link href="/dashboard" className="text-sm text-muted hover:text-primary">
              Skip setup for now
            </Link>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="mt-6">
          {hasIncome && (
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300">
              <Check size={14} /> Paycheck saved
            </p>
          )}
          <h1 className="text-3xl font-bold text-primary">Your main bills</h1>
          <p className="mt-2 text-secondary">
            Add the monthly bills that come out of checking. Start with the big ones; you can add the rest later
            on the Bills &amp; Debts page.
            {hasBills && " Bills you already added are kept."}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {BILL_SUGGESTIONS.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => addSuggestion(name)}
                className="rounded-full border border-default px-3 py-1.5 text-sm text-secondary transition hover:border-emerald-500 hover:text-primary"
              >
                {`+ ${name}`}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            <div className="hidden grid-cols-[1fr_8rem_6rem_2.5rem] gap-2 px-1 text-xs font-medium text-muted sm:grid">
              <span>Bill</span>
              <span>Amount</span>
              <span>Due day</span>
              <span />
            </div>
            {bills.map((b, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_8rem_6rem_2.5rem]">
                <input
                  aria-label={`Bill ${i + 1} name`}
                  placeholder="e.g. Rent"
                  value={b.name}
                  onChange={(e) => updateBill(i, "name", e.target.value)}
                  className={`${inputClass} col-span-2 sm:col-span-1`}
                />
                <input
                  aria-label={`Bill ${i + 1} amount`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="Amount"
                  value={b.amount}
                  onChange={(e) => updateBill(i, "amount", e.target.value)}
                  className={inputClass}
                />
                <input
                  aria-label={`Bill ${i + 1} due day of the month`}
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="31"
                  placeholder="Day"
                  value={b.dueDay}
                  onChange={(e) => updateBill(i, "dueDay", e.target.value)}
                  className={inputClass}
                />
                <button
                  type="button"
                  aria-label={`Remove bill ${i + 1}`}
                  onClick={() => setBills((rows) => (rows.length > 1 ? rows.filter((_, idx) => idx !== i) : [emptyBill()]))}
                  className="col-span-2 flex items-center justify-center rounded-lg border border-default text-muted transition hover:text-rose-300 sm:col-span-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setBills((rows) => [...rows, emptyBill()])}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300"
            >
              <Plus size={16} /> Add another bill
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={saveBills}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {busy ? "Saving..." : "See my Safe to Spend"} <ArrowRight size={16} />
            </button>
            <button type="button" onClick={finish} disabled={busy} className="text-sm text-muted hover:text-primary">
              Skip bills for now
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
