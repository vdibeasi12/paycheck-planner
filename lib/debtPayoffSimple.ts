// lib/debtPayoffSimple.ts
//
// The single-debt, fixed-payment simulation behind the free Debt Payoff
// Calculator (/calculators/debt-payoff). Moved here from
// app/components/calculators/DebtPayoffCalculator.tsx on Dec 2 2026 so the
// shareable result card (app/api/share-card) can recompute the same answer
// on the server from the raw inputs. The card never prints numbers it was
// handed; it prints what this function returns, so the image always matches
// what the calculator showed.

export type DebtPayoffResult = {
  months: number
  totalInterest: number
  totalPaid: number
  neverPaysOff: boolean
}

export const DEBT_PAYOFF_MAX_MONTHS = 600 // 50 years -- a sane cap so a too-low payment doesn't loop forever

export function simulateDebtPayoff(balance: number, apr: number, payment: number): DebtPayoffResult {
  if (balance <= 0 || payment <= 0) {
    return { months: 0, totalInterest: 0, totalPaid: 0, neverPaysOff: false }
  }
  const monthlyRate = apr / 100 / 12
  let remaining = balance
  let totalInterest = 0
  let months = 0

  while (remaining > 0 && months < DEBT_PAYOFF_MAX_MONTHS) {
    const interest = remaining * monthlyRate
    if (payment <= interest) {
      // Payment doesn't even cover interest -- balance never shrinks.
      return { months: 0, totalInterest: 0, totalPaid: 0, neverPaysOff: true }
    }
    remaining = remaining + interest - payment
    totalInterest += interest
    months++
  }

  const finalRemaining = Math.max(0, remaining)
  return {
    months,
    totalInterest,
    totalPaid: balance + totalInterest - finalRemaining,
    neverPaysOff: months >= DEBT_PAYOFF_MAX_MONTHS && remaining > 0,
  }
}
