// lib/netWorth.ts
//
// Nov 29 2026. One definition of net worth, shared by the dashboard's
// SummaryCards and the PDF summary (lib/generateSummaryPdf.ts), so the two
// can never show different numbers for the same user.
//
// Before this, the dashboard passed netWorth={-totalDebt}: it ignored every
// dollar the user owns, and a brand-new account showed "-$0.00".
//
// What counts as "owned":
//   - The checking and savings balances the user entered (cash_accounts).
//     These are the balances Safe to Spend already trusts.
//   - Only if the user has entered NO cash accounts: balances synced from a
//     linked bank (the `assets` table, written by lib/plaid.ts). Using both
//     would count the same bank account twice for anyone who linked a bank
//     AND typed its balance in by hand, and nothing links the two rows.

export type NetWorthInput = {
  cashBalances: Array<number | string | null | undefined>
  syncedAssetValues: Array<number | string | null | undefined>
  totalDebt: number
}

export type NetWorthResult = {
  totalAssets: number
  netWorth: number
  assetSource: "entered" | "synced" | "none"
}

function sum(values: Array<number | string | null | undefined>): number {
  return values.reduce<number>((s, v) => s + (Number(v) || 0), 0)
}

// Rounds to cents and turns -0 into 0, so an empty account shows "$0.00",
// not "-$0.00".
function cents(n: number): number {
  const r = Math.round(n * 100) / 100
  return r === 0 ? 0 : r
}

export function computeNetWorth(input: NetWorthInput): NetWorthResult {
  const hasEntered = input.cashBalances.length > 0
  const hasSynced = input.syncedAssetValues.length > 0
  const totalAssets = hasEntered
    ? sum(input.cashBalances)
    : hasSynced
      ? sum(input.syncedAssetValues)
      : 0
  return {
    totalAssets: cents(totalAssets),
    netWorth: cents(totalAssets - (Number(input.totalDebt) || 0)),
    assetSource: hasEntered ? "entered" : hasSynced ? "synced" : "none",
  }
}
