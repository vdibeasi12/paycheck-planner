import type { Metadata } from "next"
import Link from "next/link"
import { Wallet } from "lucide-react"
import { SALARY_AMOUNTS, salarySlug, money } from "@/lib/pseoPages"
import { taxYearFor, taxTable } from "@/lib/salaryBudget"

// Dec 1 2026: tax year is picked by date; regenerate daily so the copy
// below moves to the next year on Jan 1.
export const revalidate = 86400

export const metadata: Metadata = {
  title: "Salary Budget Breakdowns - Take-Home Pay by Salary - Paycheck Planner",
  description:
    "Real take-home pay and a 50/30/20 monthly budget breakdown for salaries from $30,000 to $150,000, using actual federal tax brackets -- not a generic estimate.",
  alternates: {
    canonical: "/budget-by-salary",
  },
}

export default function BudgetBySalaryIndexPage() {
  const year = taxYearFor()
  const t = taxTable(year)
  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <div className="mx-auto max-w-4xl px-6">
        <h1 className="mb-3 text-4xl font-bold">Budget by Salary</h1>
        <p className="mb-10 text-gray-400">
          Pick your annual salary to see real take-home pay after estimated taxes, a 50/30/20 monthly budget
          breakdown, and a debt payoff example -- all calculated, not templated.
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          {SALARY_AMOUNTS.map((amount) => (
            <Link
              key={amount}
              href={`/${salarySlug(amount)}`}
              className="flex items-center gap-3 rounded-2xl border border-gray-800 bg-[#0f172a] p-5 transition hover:border-gray-700"
            >
              <Wallet size={20} className="shrink-0 text-emerald-400" />
              <p className="font-semibold text-white">{money(amount)}/year</p>
            </Link>
          ))}
        </div>

        {/* Nov 29 2026: this hub was ~40 words of unique text -- a grid of
            links and one sentence -- which Search Console was treating as
            thin. These sections explain the method in plain terms, matching
            what lib/salaryBudget.ts actually computes. */}
        <section className="mt-12 space-y-4 text-gray-300">
          <h2 className="text-2xl font-bold text-white">How these budgets are calculated</h2>
          <p>
            Each page starts from the gross salary and estimates take-home pay with the {year} IRS single-filer tax
            brackets and the {money(t.standardDeductionSingle)} standard deduction, plus Social Security (6.2% up to the annual wage cap) and Medicare
            (1.45%). State and local income taxes, retirement contributions and health premiums are not
            included, so your real paycheck will usually be somewhat smaller.
          </p>
          <p>
            Take-home pay is then split with the 50/30/20 rule: 50% for needs like rent, utilities, groceries and
            minimum debt payments, 30% for wants, and 20% for savings and extra debt payments. Each page also
            shows a common housing guideline of about 30% of gross monthly income.
          </p>
          <h2 className="pt-4 text-2xl font-bold text-white">Budget by paycheck, not just by year</h2>
          <p>
            A yearly salary is easy to compare but hard to live on. Rent and car payments are due on fixed dates
            while paychecks land every week or two, so a budget that balances for the month can still come up
            short between paydays. Paycheck Planner maps each bill to the paycheck that has to cover it and shows
            what is safe to spend until the next one arrives.
          </p>
        </section>

        <p className="mt-10 text-sm text-gray-500">
          Have debt to pay off too?{" "}
          <Link href="/debt-payoff-plans" className="text-emerald-400 hover:underline">
            See payoff plans by debt amount
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
