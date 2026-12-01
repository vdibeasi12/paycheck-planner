// lib/__tests__/salaryBudget.test.ts
//
// Dec 1 2026. Checks the per-year tax tables behind the salary pages against
// hand-worked figures from the IRS brackets (Rev. Proc. 2025-32 for 2026,
// Rev. Proc. 2026-35 for 2027), and that the tax year switches on Jan 1.
//
// Run with: npx tsx lib/__tests__/salaryBudget.test.ts

import {
  estimateSalaryBreakdown,
  estimateFederalTax,
  taxYearFor,
  bracketPosition,
  preTaxContributionCost,
  TAX_TABLES,
} from "../salaryBudget"

let passed = 0
let failed = 0
function check(cond: boolean, label: string) {
  if (cond) passed++
  else {
    failed++
    console.error(`FAIL: ${label}`)
  }
}

// Year selection (US Eastern calendar year, clamped to the tables we have).
check(taxYearFor(new Date("2026-12-01T12:00:00Z")) === 2026, "Dec 1 2026 uses 2026")
check(taxYearFor(new Date("2027-01-01T04:59:00Z")) === 2026, "11:59pm Dec 31 Eastern is still 2026")
check(taxYearFor(new Date("2027-01-01T05:00:00Z")) === 2027, "midnight Jan 1 Eastern is 2027")
check(taxYearFor(new Date("2025-06-01T12:00:00Z")) === 2026, "before the oldest table uses the oldest")
check(taxYearFor(new Date("2030-06-01T12:00:00Z")) === 2027, "after the newest table uses the newest")

// 2026: $50,000 - $16,100 = $33,900 taxable.
// 10% x 12,400 = 1,240; 12% x (33,900 - 12,400) = 2,580; total 3,820.
const b26 = estimateSalaryBreakdown(50_000, 2026)
check(b26.taxableIncome === 33_900, "2026 $50k taxable income")
check(b26.federalTax === 3_820, `2026 $50k federal tax (got ${b26.federalTax})`)
check(b26.socialSecurity === 3_100 && b26.medicare === 725, "2026 $50k FICA")
check(b26.netAnnual === 42_355, `2026 $50k net (got ${b26.netAnnual})`)

// 2027: $50,000 - $16,600 = $33,400 taxable.
// 10% x 12,800 = 1,280; 12% x (33,400 - 12,800) = 2,472; total 3,752.
check(estimateSalaryBreakdown(50_000, 2027).federalTax === 3_752, "2027 $50k federal tax")

// 2026 $120,000: taxable 103,900. 1,240 + 12% x 38,000 (4,560) + 22% x 53,500 (11,770) = 17,570.
check(estimateFederalTax(103_900, 2026) === 17_570, "2026 $120k federal tax")

// Bracket position in gross terms: 24% starts at 105,700 + 16,100 = 121,800 in 2026.
const pos = bracketPosition(120_000, 2026)
check(pos.rate === 0.22 && pos.nextRate === 0.24 && pos.nextStartsAtGross === 121_800, "2026 $120k bracket position")
check(bracketPosition(60_000, 2026).rate === 0.12, "2026 $60k is in the 12% bracket")
check(bracketPosition(10_000, 2026).rate === 0, "income under the standard deduction owes no federal tax")

// A 5% 401(k) at $100k (2026) = $5,000, all in the 22% bracket: saves $1,100 of federal tax.
const k = preTaxContributionCost(100_000, 5_000, 2026)
check(k.federalTaxSaved === 1_100 && k.takeHomeDrop === 3_900, "2026 $100k 5% 401(k) cost")

// Every table: brackets ascend and end at Infinity.
for (const t of Object.values(TAX_TABLES)) {
  const caps = t.bracketsSingle.map((b) => b.upTo)
  check(caps.every((c, i) => i === 0 || c > caps[i - 1]), `${t.year} brackets ascend`)
  check(caps[caps.length - 1] === Infinity, `${t.year} top bracket is open-ended`)
}

console.log(`${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
