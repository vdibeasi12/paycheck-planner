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
import { getMaxDebts } from "@/lib/permissions"
import { trackOnboardingStep } from "@/lib/trackClient"

// Jan 2 2027 (audit Phase 2; Vince approved): four short steps instead of
// two -- paycheck, checking balance, bills, then debts and a goal (both
// optional) -- with a reason under every question, and "Twice a month" as a
// real pay schedule (lib/schedule.ts's semimonthly). The paycheck and the
// balance are saved together at the end of step 2, exactly as before, so a
// paycheck is never written without the checking account it deposits into.
type Frequency = "weekly" | "biweekly" | "semimonthly" | "monthly"

const FREQUENCY_OPTIONS: { value: Frequency; label: string; hint: string }[] = [
  { value: "weekly", label: "Every week", hint: "52 paychecks a year" },
  { value: "biweekly", label: "Every 2 weeks", hint: "26 paychecks a year" },
  { value: "semimonthly", label: "Twice a month", hint: "e.g. the 1st and 15th" },
  { value: "monthly", label: "Once a month", hint: "12 paychecks a year" },
]

const TOTAL_STEPS = 4

type DebtRow = { name: string; balance: string; minPayment: string; dueDay: string }
const emptyDebt = (): DebtRow => ({ name: "", balance: "", minPayment: "", dueDay: "" })

function dayLabel(n: number): string {
  if (n === 31) return "Last day of the month"
  const mod100 = n % 100
  const suffix =
    mod100 >= 11 && mod100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"
  return `${n}${suffix}`
}

const BILL_SUGGESTIONS = ["Rent or mortgage", "Car payment", "Phone", "Electric", "Internet", "Car insurance"]

type BillRow = { name: string; amount: string; dueDay: string }

const emptyBill = (name = ""): BillRow => ({ name, amount: "", dueDay: "" })

const inputClass =
  "w-full rounded-lg border border-default bg-canvas px-3 py-2.5 text-primary placeholder:text-muted focus:border-emerald-500 focus:outline-none"

export default function WelcomePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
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

  const [secondPayDay, setSecondPayDay] = useState("")

  // Step 3
  const [bills, setBills] = useState<BillRow[]>([emptyBill()])

  // Step 4 (optional)
  const [debtRows, setDebtRows] = useState<DebtRow[]>([emptyDebt()])
  const [goalTitle, setGoalTitle] = useState("")
  const [goalTarget, setGoalTarget] = useState("")
  const [debtRoom, setDebtRoom] = useState(3)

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
      const [incomeRes, billsRes, cashRes, profileRes, debtCountRes] = await Promise.all([
        supabase.from("income").select("id, income_type").eq("user_id", user.id),
        supabase.from("bills").select("id").eq("user_id", user.id).limit(1),
        supabase.from("cash_accounts").select("id, kind").eq("user_id", user.id),
        supabase.from("profiles").select("plan, is_admin").eq("id", user.id).maybeSingle(),
        supabase.from("debts").select("id", { count: "exact", head: true }).eq("user_id", user.id),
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
      // Same plan limit Bills & Debts enforces (lib/permissions.ts), so the
      // optional debts step never offers more rows than the plan allows.
      const limit = profileRes.data?.is_admin ? 999999 : getMaxDebts(profileRes.data?.plan || "free")
      setDebtRoom(Math.max(0, Math.min(3, limit - (debtCountRes.count ?? 0))))
      // Someone coming back with a paycheck already saved resumes at bills.
      if (realIncome.length > 0) setStep(3)
      setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [router])

  // Step 1 only checks the answers; nothing is written until step 2, so the
  // paycheck and the account it lands in are saved together.
  function paycheckProblem(): string | null {
    const amount = Number(payAmount)
    if (!Number.isFinite(amount) || amount <= 0) return "Enter the take-home amount of one paycheck."
    if (!nextPayDate || nextPayDate < todayISO) return "Pick your next payday (today or later)."
    if (frequency === "semimonthly") {
      const second = Number(secondPayDay)
      if (!Number.isInteger(second) || second < 1 || second > 31) return "Pick your other pay day each month."
      if (second === new Date(nextPayDate + "T00:00:00").getDate()) return "Your two pay days need to be different days."
    }
    return null
  }

  function continueFromPaycheck() {
    const problem = paycheckProblem()
    setError(problem)
    if (!problem) setStep(2)
  }

  async function savePaycheck() {
    setError(null)
    const problem = paycheckProblem()
    if (problem) {
      setError(problem)
      setStep(1)
      return
    }
    const amount = Number(payAmount)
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
        ...(frequency === "semimonthly" ? { second_pay_day: Number(secondPayDay) } : {}),
      })
      if (incErr) {
        if (String(incErr.message || "").includes("second_pay_day")) {
          throw new Error(
            "Twice-a-month pay is still being set up on our side. Pick the closest other schedule for now and change it on the Income page later."
          )
        }
        throw new Error(incErr.message || "Could not save your paycheck.")
      }

      setHasIncome(true)
      void checkAchievementsAndCelebrate()
      trackOnboardingStep("paycheck")
      trackOnboardingStep("balance")
      setStep(3)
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
      trackOnboardingStep("bills", true)
      setStep(4)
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
      setBills([emptyBill()])
      setHasBills(true)
      trackOnboardingStep("bills")
      setStep(4)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  function updateDebt(i: number, field: keyof DebtRow, value: string) {
    setDebtRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)))
  }

  // Step 4: debts and one goal, both optional. Writes the same rows Bills &
  // Debts and Goals write. A debt with a payment needs its due day -- the
  // same rule Bills & Debts enforces (Phase 1), so setup can never create
  // a payment Safe to Spend silently leaves out.
  async function saveExtras() {
    setError(null)
    const filled = debtRows.filter((d) => d.name.trim() || d.balance || d.minPayment || d.dueDay)
    for (const d of filled) {
      const name = d.name.trim()
      if (!name) return setError("Every debt needs a name.")
      const balance = Number(d.balance)
      if (!Number.isFinite(balance) || balance <= 0) return setError(`Enter what you owe on "${name}".`)
      const min = d.minPayment === "" ? 0 : Number(d.minPayment)
      if (!Number.isFinite(min) || min < 0) return setError(`Enter the monthly payment for "${name}".`)
      const day = Number(d.dueDay)
      if (min > 0 && (!Number.isInteger(day) || day < 1 || day > 31)) {
        return setError(`Enter the day of the month the "${name}" payment is due (1 to 31).`)
      }
    }
    const wantsGoal = goalTitle.trim() !== "" || goalTarget !== ""
    if (wantsGoal) {
      if (!goalTitle.trim()) return setError("Give your goal a name.")
      const target = Number(goalTarget)
      if (!Number.isFinite(target) || target <= 0) return setError("Enter how much you want to save.")
    }
    if (filled.length === 0 && !wantsGoal) {
      trackOnboardingStep("debts_goal", true)
      finish()
      return
    }

    setBusy(true)
    try {
      const { data: auth } = await supabase.auth.getUser()
      const user = auth.user
      if (!user) throw new Error("You appear to be signed out. Sign in and try again.")
      if (filled.length > 0) {
        const { error: debtErr } = await supabase.from("debts").insert(
          filled.slice(0, debtRoom).map((d) => ({
            user_id: user.id,
            name: d.name.trim(),
            balance: Number(d.balance),
            original_balance: Number(d.balance),
            interest_rate: 0,
            minimum_payment: d.minPayment === "" ? 0 : Number(d.minPayment),
            due_date: d.dueDay === "" ? null : Number(d.dueDay),
            debt_type: null,
            escrow_payment: null,
            covered_by_transfer: false,
            grace_period_days: 0,
            cash_account_id: checkingId,
          }))
        )
        if (debtErr) throw new Error(debtErr.message || "Could not save your debts.")
      }
      if (wantsGoal) {
        const { error: goalErr } = await supabase.from("financial_goals").insert({
          user_id: user.id,
          title: goalTitle.trim(),
          target_amount: Number(goalTarget),
          current_amount: 0,
          category: "Savings",
          deadline: null,
          status: "active",
        })
        if (goalErr) throw new Error(goalErr.message || "Could not save your goal.")
      }
      void checkAchievementsAndCelebrate()
      trackOnboardingStep("debts_goal")
      finish()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.")
      setBusy(false)
    }
  }

  function finish() {
    // ?from=setup shows a short "how your number works" note on arrival.
    router.push("/safe-to-spend?from=setup")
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
        {`Step ${step} of ${TOTAL_STEPS}`}
      </p>
      <div className="mt-2 flex gap-2" aria-hidden="true">
        {Array.from({ length: TOTAL_STEPS }, (_, k) => (
          <div key={k} className={`h-1.5 flex-1 rounded-full ${k < step ? "bg-emerald-500" : "bg-white/10"}`} />
        ))}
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
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
              <p className="mb-1.5 text-xs text-muted">Why we ask: Safe to Spend counts each paycheck on the day it lands.</p>
              <input
                id="next-pay"
                type="date"
                min={todayISO}
                value={nextPayDate}
                onChange={(e) => setNextPayDate(e.target.value)}
                className={inputClass}
              />
            </div>

            {frequency === "semimonthly" && (
              <div>
                <label htmlFor="second-pay-day" className="mb-1.5 block text-sm font-medium text-primary">
                  Your other pay day each month
                </label>
                <select
                  id="second-pay-day"
                  value={secondPayDay}
                  onChange={(e) => setSecondPayDay(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Choose a day</option>
                  {Array.from({ length: 31 }, (_, k) => k + 1)
                    .filter((d) => !nextPayDate || d !== new Date(nextPayDate + "T00:00:00").getDate())
                    .map((d) => (
                      <option key={d} value={String(d)}>
                        {dayLabel(d)}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={continueFromPaycheck}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
            >
              Continue <ArrowRight size={16} />
            </button>
            <Link href="/dashboard" className="text-sm text-muted hover:text-primary">
              Skip setup for now
            </Link>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="mt-6">
          <h1 className="text-3xl font-bold text-primary">Your checking balance</h1>
          <p className="mt-2 text-secondary">
            Safe to Spend starts from the money you actually have, not a guess. Between updates it moves forward on
            its own as paychecks land and bills are paid.
          </p>
          {checkingId ? (
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300">
              <Check size={14} /> Your checking balance is already saved
            </p>
          ) : (
            <div className="mt-6">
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
                Use the available balance your bank app shows today. It can be 0, and you can update it any time.
                Savings stays separate and is never counted as spendable.
              </p>
            </div>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={savePaycheck}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {busy ? "Saving..." : "Continue"} <ArrowRight size={16} />
            </button>
            <button type="button" onClick={() => setStep(1)} disabled={busy} className="text-sm text-muted hover:text-primary">
              Back
            </button>
          </div>
        </section>
      )}

      {step === 3 && (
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
          <p className="mt-2 text-sm text-muted">
            Why we ask: each bill is set aside from the paycheck before its due day, so Safe to Spend never counts
            money a bill already needs.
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
              {busy ? "Saving..." : "Continue"} <ArrowRight size={16} />
            </button>
            <button type="button" onClick={() => setStep(4)} disabled={busy} className="text-sm text-muted hover:text-primary">
              Skip bills for now
            </button>
          </div>
        </section>
      )}
      {step === 4 && (
        <section className="mt-6">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300">
            <Check size={14} /> Optional -- skip anything you like
          </p>
          <h1 className="text-3xl font-bold text-primary">Debts and a goal</h1>
          <p className="mt-2 text-secondary">
            Add credit cards or loans to see your debt-free date, and one thing you are saving for. Both are optional,
            and you can add more later.
          </p>
          <p className="mt-2 text-sm text-muted">
            Why we ask: each debt payment is set aside before its due day, like a bill. Savings goals are tracked but
            never subtracted from Safe to Spend.
          </p>

          {debtRoom > 0 ? (
            <div className="mt-5 space-y-3">
              <div className="hidden grid-cols-[1fr_7rem_7rem_5rem_2.5rem] gap-2 px-1 text-xs font-medium text-muted sm:grid">
                <span>Debt</span>
                <span>You owe</span>
                <span>Monthly payment</span>
                <span>Due day</span>
                <span />
              </div>
              {debtRows.map((d, i) => (
                <div key={i} className="grid grid-cols-3 gap-2 sm:grid-cols-[1fr_7rem_7rem_5rem_2.5rem]">
                  <input
                    aria-label={`Debt ${i + 1} name`}
                    placeholder="e.g. Visa card"
                    value={d.name}
                    onChange={(e) => updateDebt(i, "name", e.target.value)}
                    className={`${inputClass} col-span-3 sm:col-span-1`}
                  />
                  <input
                    aria-label={`Debt ${i + 1} amount owed`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="Owe"
                    value={d.balance}
                    onChange={(e) => updateDebt(i, "balance", e.target.value)}
                    className={inputClass}
                  />
                  <input
                    aria-label={`Debt ${i + 1} monthly payment`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="Payment"
                    value={d.minPayment}
                    onChange={(e) => updateDebt(i, "minPayment", e.target.value)}
                    className={inputClass}
                  />
                  <input
                    aria-label={`Debt ${i + 1} due day of the month`}
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="31"
                    placeholder="Day"
                    value={d.dueDay}
                    onChange={(e) => updateDebt(i, "dueDay", e.target.value)}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    aria-label={`Remove debt ${i + 1}`}
                    onClick={() =>
                      setDebtRows((rows) => (rows.length > 1 ? rows.filter((_, idx) => idx !== i) : [emptyDebt()]))
                    }
                    className="col-span-3 flex items-center justify-center rounded-lg border border-default py-2 text-muted transition hover:text-rose-300 sm:col-span-1 sm:py-0"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {debtRows.length < debtRoom && (
                <button
                  type="button"
                  onClick={() => setDebtRows((rows) => [...rows, emptyDebt()])}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  <Plus size={16} /> Add another debt
                </button>
              )}
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted">
              Your plan&apos;s debt slots are full -- manage debts on the Bills &amp; Debts page.
            </p>
          )}

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-primary">One thing you are saving for</h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_10rem]">
              <input
                aria-label="Goal name"
                placeholder="e.g. Emergency fund"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                className={inputClass}
              />
              <input
                aria-label="Goal amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="Amount"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={saveExtras}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {busy ? "Saving..." : "See my Safe to Spend"} <ArrowRight size={16} />
            </button>
            <button type="button" onClick={finish} disabled={busy} className="text-sm text-muted hover:text-primary">
              Skip and see my number
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
