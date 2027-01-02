"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Wallet, PiggyBank, Pencil, Trash2, Plus, ShieldAlert, X, AlertTriangle } from "lucide-react"
import { supabase } from "@/lib/supabase/client"
import { useFormatCurrency } from "@/lib/i18n/formatCurrency"
import { type StartingCash, type ProjectedCashAccountRow } from "@/lib/cashBalance"

type Props = {
  startingCash: StartingCash
  accounts: ProjectedCashAccountRow[]
}

// Rounding-safe: treat anything under half a cent as "no scheduled
// movement yet" rather than showing a confusing "projected" caption for
// float noise.
function roughlyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.005
}

type FormState = { name: string; amount: string; asOf: string }

function formatAsOf(iso: string | null): string {
  if (!iso) return ""
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function emptyForm(): FormState {
  return { name: "", amount: "", asOf: todayISO() }
}

function AccountRow({
  account,
  formatMoney,
  onSave,
  onDelete,
}: {
  account: ProjectedCashAccountRow
  formatMoney: (n: number) => string
  onSave: (id: string, name: string, amount: number, asOfDate: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>({
    name: account.name,
    amount: String(account.balance),
    asOf: account.balance_as_of,
  })

  // Note what closing the editor means here: the row falls back to rendering
  // `account.balance`, the value the server sent. If the write failed and we
  // closed anyway, the user watched their new number get replaced by the old
  // one with no explanation -- which reads as "it didn't take, type it
  // again," and typing it again hits the same failure. So the editor stays
  // open, holding what they entered, and says what went wrong.
  async function save() {
    const n = Number(form.amount)
    if (!Number.isFinite(n) || !form.asOf || !form.name.trim()) return
    setBusy(true)
    setErr(null)
    try {
      await onSave(account.id, form.name.trim(), n, form.asOf)
      setEditing(false)
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save that change.")
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Remove "${account.name}"? This can't be undone.`)) return
    setBusy(true)
    setErr(null)
    try {
      await onDelete(account.id)
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not remove that account.")
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-white/5 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-sm text-gray-400">Account name</span>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Chase Checking"
              className="mt-1 w-full rounded-lg border border-gray-700 bg-[#1a233a] px-3 py-2.5 text-base text-white placeholder-gray-500 outline-none focus:border-emerald-400"
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-400">Balance</span>
            <div className="mt-1 flex items-center rounded-lg border border-gray-700 bg-[#1a233a] px-3 focus-within:border-emerald-400">
              <span className="text-gray-300">$</span>
              <input
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                inputMode="decimal"
                placeholder="0.00"
                className="w-full bg-transparent py-2.5 pl-1 text-base text-white placeholder-gray-500 outline-none"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-sm text-gray-400">As of</span>
            <input
              type="date"
              value={form.asOf}
              onChange={(e) => setForm((f) => ({ ...f, asOf: e.target.value }))}
              max={todayISO()}
              className="mt-1 w-full rounded-lg border border-gray-700 bg-[#1a233a] px-3 py-2.5 text-base text-white outline-none focus:border-emerald-400"
            />
          </label>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={save}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black hover:bg-emerald-600 disabled:opacity-60"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={remove}
            className="ml-auto flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-red-400 hover:text-red-300 disabled:opacity-60"
          >
            <Trash2 size={14} /> Remove
          </button>
        </div>
        {err && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <span>{err} Your balance was not changed.</span>
          </p>
        )}
      </div>
    )
  }

  // QA fix (Sep 4 2026, Vince): "checking plus savings should auto adjust"
  // -- shows the AUTO-ADJUSTED number (account.projectedBalance) as the
  // headline figure once anything's actually linked to this account (see
  // lib/cashBalance.ts's projectAccountBalance), falling back to a plain
  // "As of <date>" caption when nothing's linked yet and it's identical to
  // what was last typed in.
  const isProjected = !roughlyEqual(account.projectedBalance, account.balance)

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5">
      <div className="min-w-0">
        <p className="truncate text-base font-semibold text-gray-100">{account.name}</p>
        <p className="text-sm text-gray-500">
          {isProjected
            ? `Auto-adjusted from ${formatMoney(account.balance)} on ${formatAsOf(account.balance_as_of)}`
            : `As of ${formatAsOf(account.balance_as_of)}`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xl font-bold tabular-nums text-gray-100">{formatMoney(account.projectedBalance)}</span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit ${account.name}`}
          className="rounded-lg p-2 text-emerald-400 hover:bg-white/5 hover:text-emerald-300"
        >
          <Pencil size={16} />
        </button>
      </div>
    </div>
  )
}

function AddAccountRow({
  kind,
  onAdd,
}: {
  kind: "checking" | "savings"
  onAdd: (name: string, amount: number, asOfDate: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())

  // Clearing the form and collapsing the panel on a failed insert threw away
  // what the user typed and left no account behind, with nothing on screen
  // saying so.
  async function save() {
    const n = Number(form.amount)
    if (!Number.isFinite(n) || !form.asOf) return
    setBusy(true)
    setErr(null)
    try {
      await onAdd(form.name.trim() || (kind === "checking" ? "Checking" : "Savings"), n, form.asOf)
      setForm(emptyForm())
      setOpen(false)
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not add that account.")
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 px-4 py-3 text-sm font-semibold text-gray-400 hover:border-emerald-400/50 hover:text-emerald-300"
      >
        <Plus size={16} /> Add another {kind === "checking" ? "checking" : "savings"} account
      </button>
    )
  }

  return (
    <div className="rounded-xl border border-emerald-500/30 bg-white/5 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-300">New {kind} account</span>
        <button type="button" onClick={() => setOpen(false)} aria-label="Cancel" className="text-gray-500 hover:text-white">
          <X size={16} />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm text-gray-400">Account name</span>
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder={kind === "checking" ? "e.g. Chase Checking" : "e.g. Emergency Fund"}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-[#1a233a] px-3 py-2.5 text-base text-white placeholder-gray-500 outline-none focus:border-emerald-400"
          />
        </label>
        <label className="block">
          <span className="text-sm text-gray-400">Balance</span>
          <div className="mt-1 flex items-center rounded-lg border border-gray-700 bg-[#1a233a] px-3 focus-within:border-emerald-400">
            <span className="text-gray-300">$</span>
            <input
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              inputMode="decimal"
              placeholder="0.00"
              className="w-full bg-transparent py-2.5 pl-1 text-base text-white placeholder-gray-500 outline-none"
            />
          </div>
        </label>
        <label className="block">
          <span className="text-sm text-gray-400">As of</span>
          <input
            type="date"
            value={form.asOf}
            onChange={(e) => setForm((f) => ({ ...f, asOf: e.target.value }))}
            max={todayISO()}
            className="mt-1 w-full rounded-lg border border-gray-700 bg-[#1a233a] px-3 py-2.5 text-base text-white outline-none focus:border-emerald-400"
          />
        </label>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={save}
        className="mt-3 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black hover:bg-emerald-600 disabled:opacity-60"
      >
        {busy ? "Adding..." : "Add account"}
      </button>
      {err && (
        <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>{err} Nothing was added.</span>
        </p>
      )}
    </div>
  )
}

/**
 * Manual balance entry for Checking and Savings -- the "no Plaid Auth
 * needed" way to ground Safe to Spend/Survival Mode/Paycheck Shield in real
 * money instead of a projected paycheck. Never moves money and never reads
 * a live bank feed: you type in each account's balance whenever you check
 * your bank, and Checking keeps itself current between updates by
 * projecting the pooled total forward through your income/bills/debts (see
 * lib/cashBalance.ts's resolveStartingCash) -- so it doesn't quietly go
 * stale the day after you enter it. Supports any number of accounts per
 * kind (Sep 4 2026, Vince) -- bigger type throughout and a dedicated "Add
 * another account" row per kind replace the old single-slot-per-kind
 * layout.
 *
 * Per-account auto-adjust (Sep 4 2026, Vince): each account now shows its
 * OWN auto-adjusted balance (account.projectedBalance, from
 * lib/cashBalance.ts's projectAccountBalance) once at least one bill, debt,
 * or paycheck has actually been linked to it in Bills & Debts / Income --
 * before that, an account just shows what was last typed in, same as
 * always. Savings can auto-adjust now too, for exactly the same reason
 * (something can finally be linked to it).
 */
export default function CashBalanceEditor({ startingCash, accounts }: Props) {
  const router = useRouter()
  const formatMoney = useFormatCurrency()

  const checking = accounts.filter((a) => a.kind === "checking")
  const savings = accounts.filter((a) => a.kind === "savings")
  const savingsTotal = savings.reduce((sum, a) => sum + a.projectedBalance, 0)
  const projectedCheckingTotal = checking.reduce((sum, a) => sum + a.projectedBalance, 0)
  // Jan 2 2027 (audit Phase 1): with ONE checking account, every unlinked
  // paycheck, bill and debt can only move through that account, so its row
  // shows the same auto-adjusted figure as the Checking total -- instead of
  // the typed-in figure next to a different total plus a caveat explaining
  // the gap (the test account showed $3,510 and $2,950 on one screen). The
  // figure is startingCash.amount, the one Safe to Spend already uses; no
  // number is computed here. Two or more accounts keep the per-account rows
  // and the caveat, where attributing unlinked items really is impossible.
  const singleChecking = checking.length === 1
  const checkingRows = singleChecking ? [{ ...checking[0], projectedBalance: startingCash.amount }] : checking
  // The pooled Checking total below is startingCash.amount -- the same
  // tested figure Safe to Spend uses -- not just the sum of per-account
  // rows, because those only reflect bills/debts/income actually LINKED to
  // one specific account (see CashBalanceEditor's doc comment above); an
  // unlinked item still counts toward startingCash.amount but not toward
  // any single row. When the two disagree, something is still unlinked.
  const hasUnlinkedChecking =
    !singleChecking && checking.length > 0 && !roughlyEqual(projectedCheckingTotal, startingCash.amount)

  // All three writes below discarded their result. This is easy to miss
  // because it does not look like missing error handling: `await supabase
  // .from(...).update(...)` does NOT reject on a failed write -- Supabase
  // resolves and hands the error back inside the payload. So the await
  // succeeded, router.refresh() ran, the row re-rendered with the value the
  // server still had, and the app reported nothing.
  //
  // On this component in particular that is the worst place to lose a write
  // silently. Every balance here is typed in by hand precisely because
  // nothing is linked to a bank, and it is the input Safe to Spend,
  // Survival Mode and Paycheck Shield are all built on. A dropped update
  // leaves those three answering with a stale balance the user is certain
  // they corrected.
  //
  // These throw; the row and add-panel that called them catch and say so.
  async function addAccount(kind: "checking" | "savings", name: string, amount: number, asOfDate: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error("You appear to be signed out.")
    const { error } = await supabase.from("cash_accounts").insert({
      user_id: user.id,
      kind,
      name,
      balance: amount,
      balance_as_of: asOfDate,
      updated_at: new Date().toISOString(),
    })
    if (error) {
      console.error("[CashBalanceEditor] insert failed:", error)
      throw new Error(error.message || "Could not add that account.")
    }
    router.refresh()
  }

  async function saveAccount(id: string, name: string, amount: number, asOfDate: string) {
    const { error } = await supabase
      .from("cash_accounts")
      .update({ name, balance: amount, balance_as_of: asOfDate, updated_at: new Date().toISOString() })
      .eq("id", id)
    if (error) {
      console.error("[CashBalanceEditor] update failed:", error)
      throw new Error(error.message || "Could not save that change.")
    }
    router.refresh()
  }

  async function deleteAccount(id: string) {
    const { error } = await supabase.from("cash_accounts").delete().eq("id", id)
    if (error) {
      console.error("[CashBalanceEditor] delete failed:", error)
      throw new Error(error.message || "Could not remove that account.")
    }
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5 text-sm text-amber-200">
        <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-400" />
        <p>
          <span className="font-semibold">Not linked to your bank.</span> You enter these balances yourself, and
          nothing here reads or moves real money. Between updates, checking moves forward on its own: paychecks
          add, bills and debt payments subtract.
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Wallet size={20} className="text-emerald-400 shrink-0" />
            <h3 className="text-lg font-bold text-white">Checking</h3>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold tabular-nums text-white">{formatMoney(startingCash.amount)}</p>
            {checking.length > 0 && (
              <p className="text-sm text-gray-500">
                {startingCash.asOf === todayISO()
                  ? "as of today"
                  : `auto-adjusted to today from ${formatAsOf(startingCash.asOf)}`}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {checkingRows.map((a) => (
            <AccountRow key={a.id} account={a} formatMoney={formatMoney} onSave={saveAccount} onDelete={deleteAccount} />
          ))}
          <AddAccountRow kind="checking" onAdd={(name, amount, asOf) => addAccount("checking", name, amount, asOf)} />
        </div>

        {checking.length === 0 && (
          <p className="mt-2 text-sm text-gray-500">
            Add a checking account so Safe to Spend and Paycheck Shield start from real money instead of a
            projection.
          </p>
        )}
        {hasUnlinkedChecking && (
          <p className="mt-2 text-xs text-amber-300/80">
            The accounts above ({formatMoney(projectedCheckingTotal)} combined) don&apos;t yet add up to the total
            above -- some of your bills, debts, or paychecks aren&apos;t linked to a specific account yet, so they're
            still counted overall but aren&apos;t reflected on any one account's own number.
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <PiggyBank size={20} className="text-sky-400 shrink-0" />
            <h3 className="text-lg font-bold text-white">Savings</h3>
          </div>
          <p className="text-2xl font-bold tabular-nums text-white">{formatMoney(savingsTotal)}</p>
        </div>

        <div className="mt-3 space-y-2">
          {savings.map((a) => (
            <AccountRow key={a.id} account={a} formatMoney={formatMoney} onSave={saveAccount} onDelete={deleteAccount} />
          ))}
          <AddAccountRow kind="savings" onAdd={(name, amount, asOf) => addAccount("savings", name, amount, asOf)} />
        </div>
      </div>

      {startingCash.source === "lastPaycheck" && (
        <p className="text-sm text-gray-500">
          No checking balance on file yet -- Safe to Spend is still projecting off your last paycheck.
        </p>
      )}
    </div>
  )
}
