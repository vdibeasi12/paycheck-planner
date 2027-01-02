// lib/uncountedItems.ts
//
// Jan 2 2027 (Phase 1 of the product audit). Safe to Spend only counts a
// bill or debt payment it can put on a date. lib/paycheckCycles.ts skips any
// row with no due day (`if (!row.due_date) continue`), so a $400/month card
// payment with the due day left blank silently drops out of the number --
// and the card above it still said "everything still clears." Found on the
// security test account: a $400/month credit card with no due day, about
// $800 left out before March, with the only warning buried on Bills & Debts.
//
// This file does NOT change what Safe to Spend counts. It lists exactly the
// rows the engine skips for that reason, using the SAME test the engine
// uses (`!row.due_date`), so the warning shown next to the number can never
// disagree with what the number actually left out.
//
// Pass the same arrays the page passed to the engine: for debts, the
// transfer-covered ones already removed (excludeTransferCoveredDebts) --
// those are left out on purpose, are already explained on screen, and are
// not "missing a due day."

export type UncountedItem = {
  kind: "bill" | "debt"
  name: string
  // The payment amount as stored (a bill's amount, a debt's minimum payment),
  // with the row's own frequency so the UI can say "$400/month" honestly.
  amount: number
  frequency: string | null
}

type BillLike = {
  name?: string | null
  amount?: number | string | null
  due_date?: number | null
  frequency?: string | null
}

type DebtLike = {
  name?: string | null
  minimum_payment?: number | string | null
  due_date?: number | null
  balance?: number | string | null
  frequency?: string | null
}

export function findUncountedItems(input: { bills: BillLike[]; debts: DebtLike[] }): UncountedItem[] {
  const out: UncountedItem[] = []
  for (const b of input.bills) {
    const amount = Number(b.amount) || 0
    if (b.due_date || amount <= 0) continue
    out.push({ kind: "bill", name: (b.name || "A bill").trim(), amount, frequency: b.frequency ?? null })
  }
  for (const d of input.debts) {
    const amount = Number(d.minimum_payment) || 0
    if (d.due_date || amount <= 0) continue
    // A paid-off debt (balance known and zero) has nothing left to pay, so
    // it is not "left out" of anything. A row with no balance column at all
    // is treated as still owed.
    if (d.balance !== undefined && d.balance !== null && Number(d.balance) <= 0) continue
    out.push({ kind: "debt", name: (d.name || "A debt").trim(), amount, frequency: d.frequency ?? null })
  }
  return out
}

// "month", "2 weeks", etc. for the warning copy. Unknown or missing
// frequencies read as monthly, which is how the engine recurs bills and
// debts today (lib/schedule.ts: "always recur monthly").
export function frequencyWord(frequency: string | null): string {
  switch ((frequency || "monthly").toLowerCase()) {
    case "weekly":
      return "week"
    case "biweekly":
      return "2 weeks"
    case "quarterly":
      return "quarter"
    case "annual":
    case "annually":
    case "yearly":
      return "year"
    case "bimonthly":
      return "2 months"
    default:
      return "month"
  }
}
