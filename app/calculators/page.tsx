import type { Metadata } from "next"
import Link from "next/link"
import { Calculator } from "lucide-react"
import { CALCULATORS } from "@/lib/calculators"

export const metadata: Metadata = {
  title: "Free Financial Calculators - Paycheck Planner",
  description:
    "Free calculators for paycheck take-home pay, the 50/30/20 budget rule, biweekly budgeting, debt payoff, savings goals, monthly budgets, and your emergency fund target.",
  alternates: {
    canonical: "/calculators",
  },
}

const QUESTION_GUIDE: Array<{ slug: string; question: string; answer: string }> = [
  {
    slug: "safe-to-spend",
    question: "How much can I spend before my next paycheck?",
    answer:
      "Puts your balance, paychecks and bills on one calendar and finds the lowest point before payday -- the amount you can spend today without a bill bouncing.",
  },
  {
    slug: "paycheck",
    question: "What will my paycheck actually be after taxes?",
    answer: "Turns a yearly salary into take-home pay per paycheck after federal income tax, Social Security and Medicare.",
  },
  {
    slug: "50-30-20-budget",
    question: "How should I split my take-home pay?",
    answer: "Divides your monthly take-home into needs, wants, and savings and extra debt payments using the 50/30/20 rule.",
  },
  {
    slug: "biweekly-budget",
    question: "I'm paid every two weeks but my bills are monthly. How do I budget?",
    answer: "Shows which months have a third paycheck and how to budget on two paychecks a month so the third can go to a goal.",
  },
  {
    slug: "monthly-budget",
    question: "Does my monthly budget actually balance?",
    answer: "Adds up your income and expenses line by line and shows what is left over -- or how far short you are.",
  },
  {
    slug: "debt-payoff",
    question: "When will my credit card be paid off?",
    answer: "Shows how many months a balance takes at your payment and rate, and how much interest you will pay along the way.",
  },
  {
    slug: "emergency-fund",
    question: "How big should my emergency fund be?",
    answer: "Sets a target from your real monthly essentials and shows how long it takes to reach at what you can save.",
  },
  {
    slug: "savings-goal",
    question: "How long until I reach a savings goal?",
    answer: "Works out the monthly amount for a goal date, or the date you will get there at a monthly amount.",
  },
]

export default function CalculatorsIndexPage() {
  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <div className="mx-auto max-w-4xl px-6">
        <h1 className="mb-3 text-4xl font-bold">Free Financial Calculators</h1>
        <p className="mb-10 text-gray-400">
          Quick, free tools for the paycheck and budgeting math you actually need. No signup
          required.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {CALCULATORS.map((c) => (
            <Link
              key={c.slug}
              href={`/calculators/${c.slug}`}
              className="flex items-start gap-4 rounded-2xl border border-gray-800 bg-[#0f172a] p-6 transition hover:border-gray-700"
            >
              <Calculator size={24} className="mt-0.5 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold text-white">{c.title}</p>
                <p className="mt-1 text-sm text-gray-400">{c.description}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Dec 7 2026: a question-first guide to the calculators. The hub was
            ~190 words, one of the pages Search Console left "Crawled -
            currently not indexed"; this also gives each calculator one more
            descriptive internal link. Slugs are checked against CALCULATORS
            so a renamed calculator drops out instead of linking to a 404. */}
        <h2 className="mb-3 mt-12 text-2xl font-bold">Which calculator do you need?</h2>
        <p className="mb-6 text-gray-400">
          Start with the question you are actually trying to answer. Each calculator does one job, uses the same math as
          the Paycheck Planner app, and saves nothing you type.
        </p>
        <dl className="space-y-4">
          {QUESTION_GUIDE.filter((g) => CALCULATORS.some((c) => c.slug === g.slug)).map((g) => {
            const calc = CALCULATORS.find((c) => c.slug === g.slug)!
            return (
              <div key={g.slug} className="rounded-2xl border border-gray-800 bg-[#0f172a] p-5">
                <dt className="font-semibold text-white">{g.question}</dt>
                <dd className="mt-1 text-sm text-gray-400">
                  {g.answer}{" "}
                  <Link href={`/calculators/${calc.slug}`} className="font-semibold text-emerald-400 hover:underline">
                    Use the {calc.shortTitle} calculator
                  </Link>
                </dd>
              </div>
            )
          })}
        </dl>

        {/* Programmatic budget/debt-payoff pages (Task #24) -- pre-calculated
            guides for specific salary and debt amounts, rather than a
            calculator you fill in yourself. */}
        <h2 className="mb-3 mt-12 text-2xl font-bold">Budget &amp; Debt Payoff Guides</h2>
        <p className="mb-6 text-gray-400">Pre-calculated breakdowns for specific salaries and debt balances.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/budget-by-salary"
            className="flex items-start gap-4 rounded-2xl border border-gray-800 bg-[#0f172a] p-6 transition hover:border-gray-700"
          >
            <Calculator size={24} className="mt-0.5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-white">Budget by Salary</p>
              <p className="mt-1 text-sm text-gray-400">
                Take-home pay and a 50/30/20 budget for salaries from $30k to $150k.
              </p>
            </div>
          </Link>
          <Link
            href="/debt-payoff-plans"
            className="flex items-start gap-4 rounded-2xl border border-gray-800 bg-[#0f172a] p-6 transition hover:border-gray-700"
          >
            <Calculator size={24} className="mt-0.5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-white">Debt Payoff Plans by Amount</p>
              <p className="mt-1 text-sm text-gray-400">
                Payoff time and total interest for debts from $1,000 to $100,000.
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}
