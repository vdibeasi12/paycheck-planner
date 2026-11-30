import type { Metadata } from "next"
import Link from "next/link"
import { TrendingDown } from "lucide-react"
import { ASSUMED_APR, DEBT_AMOUNTS, debtSlug, money } from "@/lib/pseoPages"

export const metadata: Metadata = {
  title: "Debt Payoff Plans by Amount - How Long & How Much Interest - Paycheck Planner",
  description:
    "See exactly how long it takes and how much interest you'll pay to get out of debt, for balances from $1,000 to $100,000, compared across realistic monthly payments.",
  alternates: {
    canonical: "/debt-payoff-plans",
  },
}

export default function DebtPayoffPlansIndexPage() {
  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <div className="mx-auto max-w-4xl px-6">
        <h1 className="mb-3 text-4xl font-bold">Debt Payoff Plans by Amount</h1>
        <p className="mb-10 text-gray-400">
          Pick your balance to see how many months it takes to pay off and how much interest you&apos;ll pay,
          compared across several realistic monthly payment amounts -- all calculated, not templated.
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          {DEBT_AMOUNTS.map((amount) => (
            <Link
              key={amount}
              href={`/${debtSlug(amount)}`}
              className="flex items-center gap-3 rounded-2xl border border-gray-800 bg-[#0f172a] p-5 transition hover:border-gray-700"
            >
              <TrendingDown size={20} className="shrink-0 text-emerald-400" />
              <p className="font-semibold text-white">{money(amount)}</p>
            </Link>
          ))}
        </div>

        {/* Nov 29 2026: this hub was ~47 words of unique text, which Search
            Console was treating as thin. These sections describe what
            lib/pseoPages.ts and the payoff engine actually compute. */}
        <section className="mt-12 space-y-4 text-gray-300">
          <h2 className="text-2xl font-bold text-white">How these payoff plans are calculated</h2>
          <p>
            Every plan runs the same month-by-month amortization engine as the Payoff Plan inside Paycheck
            Planner: interest is added to the balance each month, your payment is applied, and the count stops
            when the balance reaches zero. The pages assume a {ASSUMED_APR}% APR, close to a typical U.S. credit
            card rate. A lower rate pays off faster and a higher one slower.
          </p>
          <p>
            Each balance is compared across several monthly payments, starting with an estimated minimum payment
            of 2% of the balance (at least $25). The higher payment options are scaled to the balance, so even
            the $100,000 plan compares payments that actually reduce the debt instead of only covering interest.
          </p>
          <h2 className="pt-4 text-2xl font-bold text-white">Snowball or avalanche?</h2>
          <p>
            With more than one debt, the order matters. The avalanche method pays the highest interest rate first
            and usually costs the least. The snowball method pays the smallest balance first, so you clear whole
            debts sooner and stay motivated. Paycheck Planner compares both against your real debts and shows how
            much you can safely put toward them from each paycheck.
          </p>
        </section>

        <p className="mt-10 text-sm text-gray-500">
          Want to budget around a specific salary too?{" "}
          <Link href="/budget-by-salary" className="text-emerald-400 hover:underline">
            See budget breakdowns by salary
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
