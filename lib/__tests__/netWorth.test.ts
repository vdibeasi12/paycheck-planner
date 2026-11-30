// lib/__tests__/netWorth.test.ts
//
// Nov 29 2026. Pins the net worth rule in lib/netWorth.ts, shared by the
// dashboard card and the PDF summary. What each test protects:
//
//   Test 1: a brand-new account shows $0.00, never "-$0.00".
//   Test 2: entered checking/savings balances count as owned, minus debt.
//   Test 3: bank-synced balances are used only when nothing was entered.
//   Test 4: entered + synced are never added together (no double count).
//   Test 5: string balances from the database parse, junk counts as 0.
//   Test 6: cents rounding does not leave float noise in the result.
//
// Run with: npx tsx lib/__tests__/netWorth.test.ts

import { computeNetWorth } from "../netWorth"

let passed = 0
let failed = 0

function assertTrue(cond: boolean, label: string) {
  if (cond) {
    passed++
    console.log(`  PASS  ${label}`)
  } else {
    failed++
    console.error(`  FAIL  ${label}`)
  }
}

function assertEqual(actual: unknown, expected: unknown, label: string) {
  assertTrue(Object.is(actual, expected), `${label} (got ${String(actual)}, expected ${String(expected)})`)
}

function main() {
  console.log("Test 1 -- empty account is exactly 0, not -0")
  {
    const r = computeNetWorth({ cashBalances: [], syncedAssetValues: [], totalDebt: 0 })
    assertEqual(r.netWorth, 0, "netWorth is +0")
    assertTrue(!Object.is(r.netWorth, -0), "netWorth is not -0")
    assertEqual(r.totalAssets, 0, "totalAssets is 0")
    assertEqual(r.assetSource, "none", "assetSource is none")
  }

  console.log("\nTest 2 -- entered balances minus debt")
  {
    const r = computeNetWorth({ cashBalances: [3353.13, 73.77, 500], syncedAssetValues: [], totalDebt: 10000 })
    assertEqual(r.totalAssets, 3926.9, "assets = 3353.13 + 73.77 + 500")
    assertEqual(r.netWorth, -6073.1, "net worth = 3926.90 - 10000")
    assertEqual(r.assetSource, "entered", "assetSource is entered")
  }

  console.log("\nTest 3 -- synced balances used only when nothing entered")
  {
    const r = computeNetWorth({ cashBalances: [], syncedAssetValues: [1200, 300], totalDebt: 1000 })
    assertEqual(r.totalAssets, 1500, "assets = synced 1200 + 300")
    assertEqual(r.netWorth, 500, "net worth = 1500 - 1000")
    assertEqual(r.assetSource, "synced", "assetSource is synced")
  }

  console.log("\nTest 4 -- entered and synced are never added together")
  {
    const r = computeNetWorth({ cashBalances: [1000], syncedAssetValues: [1000], totalDebt: 0 })
    assertEqual(r.totalAssets, 1000, "the same $1,000 is counted once, not twice")
    assertEqual(r.assetSource, "entered", "entered wins over synced")
  }

  console.log("\nTest 5 -- database strings parse, junk counts as 0")
  {
    const r = computeNetWorth({ cashBalances: ["250.50", null, "abc", undefined], syncedAssetValues: [], totalDebt: 50 })
    assertEqual(r.totalAssets, 250.5, "only the valid string counts")
    assertEqual(r.netWorth, 200.5, "net worth = 250.50 - 50")
  }

  console.log("\nTest 6 -- no float noise")
  {
    const r = computeNetWorth({ cashBalances: [0.1, 0.2], syncedAssetValues: [], totalDebt: 0 })
    assertEqual(r.totalAssets, 0.3, "0.1 + 0.2 shows as 0.3")
    const z = computeNetWorth({ cashBalances: [100], syncedAssetValues: [], totalDebt: 100 })
    assertTrue(!Object.is(z.netWorth, -0), "owning exactly what you owe is +0, not -0")
  }

  console.log(`\n${passed} passed, ${failed} failed`)
  if (failed > 0) process.exit(1)
}

main()
