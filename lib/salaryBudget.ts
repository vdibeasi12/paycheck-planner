// lib/salaryBudget.ts
// Real tax/budget math for the salary-based programmatic SEO pages (Task
// #24, app/[pseoSlug]/page.tsx). Deliberately not a thin/templated page --
// every number here is a genuine calculation using published IRS and SSA
// figures for the tax year in effect, rather than a guessed or placeholder
// figure. Same "reasonable estimate, not a tax return" posture as
// app/components/calculators/PaycheckCalculator.tsx: no state tax, no
// filing-status variation, no itemized deductions -- called out explicitly
// in the page copy as an assumption.
//
// Dec 1 2026: Search Console showed these pages still citing 2024 brackets.
// The figures are now kept per tax year and picked by date, so the pages
// move to the next year's numbers on Jan 1 without a code change (the page
// route revalidates daily). Sources:
//   2026: IRS Rev. Proc. 2025-32 (brackets, $16,100 standard deduction);
//         SSA 2026 wage base $184,500.
//   2027: IRS Rev. Proc. 2026-35 (brackets, $16,600 standard deduction);
//         SSA 2027 wage base $192,300.
// To add a year: add a TAX_TABLES entry. Years after the newest entry keep
// using the newest entry until it is added.

export const SS_RATE = 0.062
export const MEDICARE_RATE = 0.0145
/** Social Security + Medicare, the employee share of FICA. */
export const FICA_RATE = SS_RATE + MEDICARE_RATE

export type TaxBracket = { rate: number; upTo: number }

export type TaxYearTable = {
  year: number
  standardDeductionSingle: number
  ssWageBase: number
  // Single-filer marginal brackets on taxable income (after the standard
  // deduction): rate applies to income above the previous bracket's cap, up
  // to `upTo` (the last bracket's upTo is Infinity).
  bracketsSingle: TaxBracket[]
}

export const TAX_TABLES: Record<number, TaxYearTable> = {
  2026: {
    year: 2026,
    standardDeductionSingle: 16_100,
    ssWageBase: 184_500,
    bracketsSingle: [
      { rate: 0.1, upTo: 12_400 },
      { rate: 0.12, upTo: 50_400 },
      { rate: 0.22, upTo: 105_700 },
      { rate: 0.24, upTo: 201_775 },
      { rate: 0.32, upTo: 256_225 },
      { rate: 0.35, upTo: 640_600 },
      { rate: 0.37, upTo: Infinity },
    ],
  },
  2027: {
    year: 2027,
    standardDeductionSingle: 16_600,
    ssWageBase: 192_300,
    bracketsSingle: [
      { rate: 0.1, upTo: 12_800 },
      { rate: 0.12, upTo: 52_025 },
      { rate: 0.22, upTo: 109_125 },
      { rate: 0.24, upTo: 208_325 },
      { rate: 0.32, upTo: 264_550 },
      { rate: 0.35, upTo: 661_375 },
      { rate: 0.37, upTo: Infinity },
    ],
  },
}

const TABLE_YEARS = Object.keys(TAX_TABLES)
  .map(Number)
  .sort((a, b) => a - b)

/**
 * The tax year whose figures apply on `date` (US calendar year). Before the
 * oldest table it uses the oldest; after the newest it uses the newest.
 */
export function taxYearFor(date: Date = new Date()): number {
  // US Eastern time is a fine proxy for "the US calendar year": it flips
  // to the new year no later than any US mainland time zone.
  const year = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric" }).format(date)
  )
  let chosen = TABLE_YEARS[0]
  for (const y of TABLE_YEARS) if (y <= year) chosen = y
  return chosen
}

export function taxTable(year: number = taxYearFor()): TaxYearTable {
  return TAX_TABLES[year] ?? TAX_TABLES[taxYearFor(new Date(Date.UTC(year, 6, 1)))]
}

/** Marginal-bracket federal income tax on the given taxable income (post-deduction). */
export function estimateFederalTax(taxableIncome: number, year: number = taxYearFor()): number {
  let tax = 0
  let lastCap = 0
  for (const bracket of taxTable(year).bracketsSingle) {
    if (taxableIncome <= lastCap) break
    const taxableInBracket = Math.min(taxableIncome, bracket.upTo) - lastCap
    tax += taxableInBracket * bracket.rate
    lastCap = bracket.upTo
    if (taxableIncome <= bracket.upTo) break
  }
  return Math.round(tax)
}

export type BracketPosition = {
  /** Federal rate on the next dollar of taxable income. */
  rate: number
  /** Gross salary where this bracket starts (0 for the lowest). */
  startsAtGross: number
  /** Gross salary where the next bracket starts, or null in the top bracket. */
  nextStartsAtGross: number | null
  nextRate: number | null
}

/** Where a gross salary sits in the federal brackets, expressed in gross-pay terms. */
export function bracketPosition(grossAnnual: number, year: number = taxYearFor()): BracketPosition {
  const t = taxTable(year)
  const taxable = Math.max(0, grossAnnual - t.standardDeductionSingle)
  let lastCap = 0
  for (let i = 0; i < t.bracketsSingle.length; i++) {
    const b = t.bracketsSingle[i]
    // A taxable income exactly on a cap is still in that bracket; the next
    // dollar is taxed at the next rate, which is what "marginal" means here.
    if (taxable < b.upTo) {
      const next = t.bracketsSingle[i + 1]
      return {
        rate: taxable <= 0 ? 0 : b.rate,
        startsAtGross: taxable <= 0 ? 0 : lastCap + t.standardDeductionSingle,
        nextStartsAtGross: taxable <= 0 ? t.standardDeductionSingle : next ? b.upTo + t.standardDeductionSingle : null,
        nextRate: taxable <= 0 ? t.bracketsSingle[0].rate : next ? next.rate : null,
      }
    }
    lastCap = b.upTo
  }
  const top = t.bracketsSingle[t.bracketsSingle.length - 1]
  return { rate: top.rate, startsAtGross: lastCap + t.standardDeductionSingle, nextStartsAtGross: null, nextRate: null }
}

export type SalaryBreakdown = {
  taxYear: number
  grossAnnual: number
  standardDeduction: number
  taxableIncome: number
  federalTax: number
  socialSecurity: number
  medicare: number
  totalTax: number
  netAnnual: number
  netMonthly: number
  netBiweekly: number
  effectiveTaxRate: number // total tax / gross, as a percent (one decimal)
}

export function estimateSalaryBreakdown(grossAnnual: number, year: number = taxYearFor()): SalaryBreakdown {
  const t = taxTable(year)
  const taxableIncome = Math.max(0, grossAnnual - t.standardDeductionSingle)
  const federalTax = estimateFederalTax(taxableIncome, t.year)
  const socialSecurity = Math.round(Math.min(grossAnnual, t.ssWageBase) * SS_RATE)
  const medicare = Math.round(grossAnnual * MEDICARE_RATE)
  const totalTax = federalTax + socialSecurity + medicare
  const netAnnual = grossAnnual - totalTax
  return {
    taxYear: t.year,
    grossAnnual,
    standardDeduction: t.standardDeductionSingle,
    taxableIncome,
    federalTax,
    socialSecurity,
    medicare,
    totalTax,
    netAnnual,
    netMonthly: Math.round((netAnnual / 12) * 100) / 100,
    netBiweekly: Math.round((netAnnual / 26) * 100) / 100,
    effectiveTaxRate: Math.round((totalTax / grossAnnual) * 1000) / 10,
  }
}

/**
 * How much of a pre-tax (traditional 401(k)) contribution actually comes out
 * of take-home pay: the contribution lowers federal taxable income but not
 * Social Security or Medicare wages.
 */
export function preTaxContributionCost(
  grossAnnual: number,
  contributionAnnual: number,
  year: number = taxYearFor()
): { contribution: number; federalTaxSaved: number; takeHomeDrop: number } {
  const t = taxTable(year)
  const before = Math.max(0, grossAnnual - t.standardDeductionSingle)
  const after = Math.max(0, before - contributionAnnual)
  const federalTaxSaved = estimateFederalTax(before, t.year) - estimateFederalTax(after, t.year)
  return { contribution: contributionAnnual, federalTaxSaved, takeHomeDrop: contributionAnnual - federalTaxSaved }
}

export type BudgetSplit = {
  needs: number
  wants: number
  savingsAndDebt: number
}

/** Classic 50/30/20 rule applied to monthly take-home (net) income. */
export function budgetSplit(netMonthly: number): BudgetSplit {
  return {
    needs: Math.round(netMonthly * 0.5),
    wants: Math.round(netMonthly * 0.3),
    savingsAndDebt: Math.round(netMonthly * 0.2),
  }
}

/** The common "30% of gross monthly income" rent/mortgage affordability rule. */
export function recommendedMonthlyHousing(grossAnnual: number): number {
  return Math.round((grossAnnual / 12) * 0.3)
}
