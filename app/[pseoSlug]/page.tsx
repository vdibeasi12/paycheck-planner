// app/[pseoSlug]/page.tsx
// Task #24: programmatic SEO pages by salary and debt amount. Every number
// on these pages is a real calculation (lib/salaryBudget.ts's bracket-based
// tax math, lib/payoffSimulate.ts's actual amortization engine) -- not
// placeholder/templated text. Fully server-rendered (no "use client"): all
// the math runs at request/build time, so the page ships as plain HTML.
//
// One dynamic route serves both "budget-on-<amount>-salary" and
// "payoff-plan-for-<amount>-in-debt" because Next.js route segments can't
// mix static text with a dynamic param in a single folder name (see
// lib/pseoPages.ts for why). Static routes elsewhere in app/ (e.g.
// app/pricing) always take priority over this catch-all at the same level,
// so this can't shadow any existing page.
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  SALARY_AMOUNTS,
  DEBT_AMOUNTS,
  ASSUMED_APR,
  salarySlug,
  debtSlug,
  parseSalarySlug,
  parseDebtSlug,
  getSalaryPageData,
  getDebtPageData,
  money,
} from "@/lib/pseoPages"
import {
  isFeaturedSalary,
  isFeaturedDebt,
  featuredSalaryContent,
  featuredDebtContent,
  type FeaturedContent,
} from "@/lib/pseoFeatured"

// Dec 7 2026: only six of these pages are offered to Google (see
// lib/pseoFeatured.ts). The rest stay live for visitors and keep passing
// link value (follow), but are kept out of the index and the sitemap.
const NOINDEX_FOLLOW: Metadata["robots"] = { index: false, follow: true }

// Dec 1 2026: the tax figures are picked by date (lib/salaryBudget.ts
// taxYearFor). These pages currently render per request (the root layout
// reads cookies), so they switch to the next tax year's numbers on Jan 1 on
// their own; the daily revalidate keeps that true if they ever become static.
export const revalidate = 86400

const pct = (rate: number) => `${Math.round(rate * 1000) / 10}%`
const cents = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function generateStaticParams() {
  return [...SALARY_AMOUNTS.map((a) => ({ pseoSlug: salarySlug(a) })), ...DEBT_AMOUNTS.map((a) => ({ pseoSlug: debtSlug(a) }))]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pseoSlug: string }>
}): Promise<Metadata> {
  const { pseoSlug } = await params

  const salaryAmount = parseSalarySlug(pseoSlug)
  if (salaryAmount !== null) {
    const d = getSalaryPageData(salaryAmount)
    const year = d?.breakdown.taxYear
    const monthly = d ? money(d.breakdown.netMonthly) : ""
    return {
      title: `Budget on a ${money(salaryAmount)} Salary (${year}): ${monthly}/Month Take-Home`,
      description: d
        ? `${money(salaryAmount)} a year is about ${monthly} a month after ${year} federal tax, Social Security and Medicare (${cents(d.hourly.gross)}/hour gross). See the ${pct(d.bracket.rate)} bracket math, rent you can afford, a 50/30/20 budget and paycheck amounts.`
        : undefined,
      alternates: { canonical: `/${pseoSlug}` },
      ...(isFeaturedSalary(salaryAmount) ? {} : { robots: NOINDEX_FOLLOW }),
    }
  }

  const debtAmount = parseDebtSlug(pseoSlug)
  if (debtAmount !== null) {
    const d = getDebtPageData(debtAmount)
    const t36 = d?.targets.find((t) => t.months === 36)
    return {
      title: `How to Pay Off ${money(debtAmount)} in Debt: Payments, Payoff Time & Interest`,
      description: t36
        ? `Paying off ${money(debtAmount)} in 3 years at ${ASSUMED_APR}% APR takes about ${money(t36.payment)}/month and ${money(t36.totalInterest)} in interest. Compare payoff time by payment, the payment for 1-5 years, and what a lower rate saves.`
        : undefined,
      alternates: { canonical: `/${pseoSlug}` },
      ...(isFeaturedDebt(debtAmount) ? {} : { robots: NOINDEX_FOLLOW }),
    }
  }

  return {}
}

function nearbyAmounts(amount: number, all: number[]): { prev: number | null; next: number | null } {
  const idx = all.indexOf(amount)
  return {
    prev: idx > 0 ? all[idx - 1] : null,
    next: idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null,
  }
}

function FaqSchema({ items }: { items: Array<{ q: string; a: string }> }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  }
  return (
    <script
      type="application/ld+json"
      // Structured data must be inline JSON, not user input -- safe from XSS.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}

function FeaturedSections({ content }: { content: FeaturedContent | null }) {
  if (!content) return null
  return (
    <>
      {content.sections.map((section) => (
        <section key={section.heading} className="mb-8">
          <h2 className="mb-3 text-2xl font-bold">{section.heading}</h2>
          {section.paragraphs.map((p, i) => (
            <p key={i} className="mb-3 leading-relaxed text-gray-300">
              {p}
            </p>
          ))}
        </section>
      ))}
    </>
  )
}

function SalaryPage({ amount }: { amount: number }) {
  const data = getSalaryPageData(amount)
  if (!data) notFound()
  const {
    breakdown,
    split,
    recommendedHousing,
    payoffExample,
    bracket,
    keepPerThousand,
    roomToNextBracket,
    hourly,
    paychecks,
    retirement,
    rent,
    emergencyFund,
    neighbors,
  } = data
  const { prev, next } = nearbyAmounts(amount, SALARY_AMOUNTS)
  const year = breakdown.taxYear
  const featured = featuredSalaryContent(data)

  const faqs = [
    {
      q: `What is the take-home pay for a ${money(amount)} salary?`,
      a: `After estimated federal tax, Social Security, and Medicare, a ${money(amount)} salary comes out to roughly ${money(breakdown.netMonthly)} per month, or ${money(breakdown.netBiweekly)} per biweekly paycheck.`,
    },
    {
      q: `How much of a ${money(amount)} salary goes to taxes?`,
      a: `Around ${money(breakdown.totalTax)} per year (about ${breakdown.effectiveTaxRate}% of gross pay) between ${year} federal income tax, Social Security, and Medicare, assuming a single filer taking the standard deduction with no state income tax.`,
    },
    {
      q: `What tax bracket is a ${money(amount)} salary in?`,
      a: `For a single filer in ${year}, ${money(amount)} minus the ${money(breakdown.standardDeduction)} standard deduction leaves ${money(breakdown.taxableIncome)} of taxable income, which puts the top dollars in the ${pct(bracket.rate)} federal bracket. Only the income above ${money(bracket.startsAtGross)} of salary is taxed at that rate, which is why the overall federal rate is much lower.`,
    },
    {
      q: `What is ${money(amount)} a year per hour?`,
      a: `About ${cents(hourly.gross)} an hour before taxes at 40 hours a week for 52 weeks (2,080 hours), or roughly ${cents(hourly.net)} an hour after estimated federal tax, Social Security and Medicare.`,
    },
    {
      q: `How much rent or mortgage can I afford on ${money(amount)} a year?`,
      a: `Using the common rule of spending no more than 30% of gross monthly income on housing, that's about ${money(recommendedHousing)} per month on a ${money(amount)} salary.`,
    },
    {
      q: `How much should I save or put toward debt each month on ${money(amount)}?`,
      a: `Following the 50/30/20 rule (50% needs, 30% wants, 20% savings and extra debt payments) on take-home pay, that's about ${money(split.savingsAndDebt)} per month toward savings and debt on a ${money(amount)} salary.`,
    },
  ]
  faqs.push(...(featured?.faqs ?? []))

  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <FaqSchema items={faqs} />
      <div className="mx-auto max-w-3xl px-6">
        <Link href="/budget-by-salary" className="text-sm font-semibold text-emerald-400 hover:underline">
          &larr; All salary budgets
        </Link>
        <h1 className="mb-2 mt-4 text-4xl font-bold">Budget on a {money(amount)} Salary</h1>
        <p className="mb-8 text-gray-400">
          A {money(amount)} salary works out to about {money(breakdown.netMonthly)} a month after {year} federal taxes,
          or {cents(hourly.gross)} an hour before tax. Your top dollars fall in the {pct(bracket.rate)} federal
          bracket, so each extra $1,000 you earn adds about {money(keepPerThousand)} to take-home pay.
        </p>

        <FeaturedSections content={featured} />

        {/* Take-home pay */}
        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Estimated take-home pay</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-gray-400">Per year</p>
              <p className="text-2xl font-bold text-emerald-400">{money(breakdown.netAnnual)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Per month</p>
              <p className="text-2xl font-bold text-emerald-400">{money(breakdown.netMonthly)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Per biweekly paycheck</p>
              <p className="text-2xl font-bold text-emerald-400">{money(breakdown.netBiweekly)}</p>
            </div>
          </div>

          <table className="mt-6 w-full text-sm">
            <tbody>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-400">Gross annual pay</td>
                <td className="py-2 text-right font-semibold">{money(breakdown.grossAnnual)}</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-400">Estimated federal income tax</td>
                <td className="py-2 text-right font-semibold">-{money(breakdown.federalTax)}</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-400">Social Security (6.2%)</td>
                <td className="py-2 text-right font-semibold">-{money(breakdown.socialSecurity)}</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-400">Medicare (1.45%)</td>
                <td className="py-2 text-right font-semibold">-{money(breakdown.medicare)}</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 font-semibold text-white">Net annual pay</td>
                <td className="py-2 text-right font-bold text-emerald-400">{money(breakdown.netAnnual)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-4 text-xs text-gray-500">
            Estimated using {year} federal tax brackets for a single filer taking the {money(breakdown.standardDeduction)} standard deduction, with no state
            income tax and no other deductions or credits. Your actual take-home pay will vary by filing status,
            state, and withholding elections -- use the free{" "}
            <Link href="/calculators/paycheck" className="text-emerald-400 hover:underline">
              paycheck calculator
            </Link>{" "}
            to plug in your own numbers.
          </p>
        </section>

        {/* Paychecks and hourly */}
        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">{money(amount)} a year by paycheck and by the hour</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400">
                <th className="pb-2">Pay schedule</th>
                <th className="pb-2 text-right">Take-home per paycheck</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-300">Weekly (52 paychecks)</td>
                <td className="py-2 text-right font-semibold">{money(paychecks.weekly)}</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-300">Every two weeks (26 paychecks)</td>
                <td className="py-2 text-right font-semibold">{money(paychecks.biweekly)}</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-300">Twice a month (24 paychecks)</td>
                <td className="py-2 text-right font-semibold">{money(paychecks.semimonthly)}</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-300">Monthly (12 paychecks)</td>
                <td className="py-2 text-right font-semibold">{money(paychecks.monthly)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-4 text-sm text-gray-400">
            At 2,080 working hours a year, {money(amount)} is {cents(hourly.gross)} an hour before tax and about{" "}
            {cents(hourly.net)} an hour after. If you&apos;re paid every two weeks, two months a year have a third
            paycheck -- an extra {money(paychecks.biweekly)} that a monthly budget doesn&apos;t count on.
          </p>
        </section>

        {/* Bracket, raise and 401(k) math */}
        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Your tax bracket at {money(amount)}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-800 p-4">
              <p className="text-sm text-gray-400">Federal bracket ({year})</p>
              <p className="text-2xl font-bold">{pct(bracket.rate)}</p>
              <p className="mt-1 text-xs text-gray-500">Rate on your next dollar of pay</p>
            </div>
            <div className="rounded-xl border border-gray-800 p-4">
              <p className="text-sm text-gray-400">Overall tax rate</p>
              <p className="text-2xl font-bold">{breakdown.effectiveTaxRate}%</p>
              <p className="mt-1 text-xs text-gray-500">Federal tax + Social Security + Medicare</p>
            </div>
            <div className="rounded-xl border border-gray-800 p-4">
              <p className="text-sm text-gray-400">You keep per extra $1,000</p>
              <p className="text-2xl font-bold">{money(keepPerThousand)}</p>
              <p className="mt-1 text-xs text-gray-500">
                After {pct(bracket.rate)} federal and 7.65% payroll tax
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-400">
            {roomToNextBracket !== null && bracket.nextRate !== null ? (
              <>
                The {pct(bracket.nextRate)} bracket starts at a salary of about{" "}
                {money(bracket.nextStartsAtGross ?? 0)}, {money(roomToNextBracket)} above this one. A raise past that
                point is still worth taking: only the dollars above the line are taxed at the higher rate, never the
                whole salary.
              </>
            ) : (
              <>You&apos;re in the top federal bracket; only income above that line is taxed at this rate.</>
            )}
          </p>
          <p className="mt-2 text-sm text-gray-400">
            Putting {retirement.percent}% of pay into a traditional 401(k) here is {money(retirement.monthlyContribution)}{" "}
            a month, but take-home pay only drops by about {money(retirement.monthlyTakeHomeDrop)}, because the
            contribution lowers your federal tax by about {money(retirement.monthlyTaxSaved)} a month. (Social Security
            and Medicare still apply to that money.)
          </p>
        </section>

        {/* Rent */}
        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">How much rent you can afford on {money(amount)}</h2>
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-300">Comfortable (25% of gross)</td>
                <td className="py-2 text-right font-semibold">{money(rent.comfortable)}/mo</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-300">The 30% rule</td>
                <td className="py-2 text-right font-semibold">{money(rent.thirtyPercent)}/mo</td>
              </tr>
              <tr className="border-t border-gray-800">
                <td className="py-2 text-gray-300">Landlord income check (salary of 40x rent)</td>
                <td className="py-2 text-right font-semibold">{money(rent.landlordMax)}/mo</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-4 text-sm text-gray-400">
            The 30% rule is based on gross pay, so on take-home pay it&apos;s really {rent.thirtyPercentShareOfTakeHome}%
            of what lands in your account each month -- before utilities, renter&apos;s insurance or a car payment. If
            your other fixed bills are high, the 25% figure is the safer target.
          </p>
        </section>

        {/* 50/30/20 budget */}
        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Recommended monthly budget (50/30/20 rule)</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-800 p-4">
              <p className="text-sm text-gray-400">Needs (50%)</p>
              <p className="text-2xl font-bold">{money(split.needs)}</p>
              <p className="mt-1 text-xs text-gray-500">Housing, groceries, utilities, minimum debt payments</p>
            </div>
            <div className="rounded-xl border border-gray-800 p-4">
              <p className="text-sm text-gray-400">Wants (30%)</p>
              <p className="text-2xl font-bold">{money(split.wants)}</p>
              <p className="mt-1 text-xs text-gray-500">Dining out, entertainment, subscriptions</p>
            </div>
            <div className="rounded-xl border border-gray-800 p-4">
              <p className="text-sm text-gray-400">Savings &amp; extra debt (20%)</p>
              <p className="text-2xl font-bold">{money(split.savingsAndDebt)}</p>
              <p className="mt-1 text-xs text-gray-500">Emergency fund, retirement, extra debt payments</p>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-400">
            The 30% housing affordability rule suggests spending up to <strong className="text-white">{money(recommendedHousing)}</strong> per
            month on rent or mortgage on a {money(amount)} salary.
          </p>
          <p className="mt-2 text-sm text-gray-400">
            Want to test different percentages against your own numbers? Use the free{" "}
            <Link href="/calculators/50-30-20-budget" className="text-emerald-400 hover:underline">
              50/30/20 budget calculator
            </Link>
            . New to budgeting by paycheck?{" "}
            <Link
              href="/university/budgeting/building-your-first-paycheck-budget"
              className="text-emerald-400 hover:underline"
            >
              Start with Building your first paycheck budget
            </Link>{" "}
            in Paycheck Planner University.
          </p>
        </section>

        {/* Debt payoff example */}
        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">What that budget could do for debt</h2>
          {payoffExample.nonAmortizing ? (
            <p className="text-gray-300">
              Dedicating your {money(payoffExample.extraPayment)}/month savings-and-debt share to a{" "}
              {money(payoffExample.startingBalance)} balance at {payoffExample.apr}% APR isn&apos;t quite enough to
              make progress on its own -- it would need to be paired with the balance&apos;s own minimum payment.
            </p>
          ) : (
            <p className="text-gray-300">
              If you put your entire {money(payoffExample.extraPayment)}/month savings-and-debt share toward a{" "}
              {money(payoffExample.startingBalance)} credit card balance at {payoffExample.apr}% APR (a typical rate),
              you&apos;d be debt-free in about{" "}
              <strong className="text-white">
                {payoffExample.months} month{payoffExample.months === 1 ? "" : "s"}
              </strong>{" "}
              and pay roughly <strong className="text-white">{money(payoffExample.totalInterest)}</strong> in total
              interest.
            </p>
          )}
          <p className="mt-4 text-sm text-gray-400">
            Have a different balance in mind?{" "}
            <Link href="/debt-payoff-plans" className="text-emerald-400 hover:underline">
              See payoff plans by debt amount
            </Link>{" "}
            or run your own numbers in the free{" "}
            <Link href="/calculators/debt-payoff" className="text-emerald-400 hover:underline">
              debt payoff calculator
            </Link>
            .
          </p>
        </section>

        {/* Emergency fund */}
        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Emergency fund target on {money(amount)}</h2>
          <p className="text-gray-300">
            With needs at about {money(split.needs)} a month, three months of essentials is{" "}
            <strong className="text-white">{money(emergencyFund.threeMonths)}</strong> and six months is{" "}
            <strong className="text-white">{money(emergencyFund.sixMonths)}</strong>. Saving the full{" "}
            {money(split.savingsAndDebt)} savings share each month reaches the three-month mark in about{" "}
            {emergencyFund.monthsToThree} months.
          </p>
        </section>

        {/* Neighbors */}
        {neighbors.length > 0 && (
          <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
            <h2 className="mb-4 text-xl font-bold">Compared with nearby salaries</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400">
                  <th className="pb-2">Salary</th>
                  <th className="pb-2 text-right">Take-home per month</th>
                  <th className="pb-2 text-right">Difference</th>
                </tr>
              </thead>
              <tbody>
                {[...neighbors, { amount, netMonthly: breakdown.netMonthly, diffMonthly: 0 }]
                  .sort((a, b) => a.amount - b.amount)
                  .map((n) => (
                    <tr key={n.amount} className="border-t border-gray-800">
                      <td className="py-2">
                        {n.amount === amount ? (
                          <span className="font-semibold text-white">{money(n.amount)} (this page)</span>
                        ) : (
                          <Link href={`/${salarySlug(n.amount)}`} className="text-emerald-400 hover:underline">
                            {money(n.amount)}
                          </Link>
                        )}
                      </td>
                      <td className="py-2 text-right font-semibold">{money(n.netMonthly)}</td>
                      <td className="py-2 text-right text-gray-400">
                        {n.diffMonthly === 0 ? "--" : `${n.diffMonthly > 0 ? "+" : "-"}${money(Math.abs(n.diffMonthly))}`}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="mt-4 text-sm text-gray-400">
              A $10,000 change in salary moves take-home pay by much less than $833 a month, because taxes take a
              share of every added dollar.
            </p>
          </section>
        )}

        {/* FAQ */}
        <section className="mb-10 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Frequently asked questions</h2>
          <div className="space-y-5">
            {faqs.map((f) => (
              <div key={f.q}>
                <p className="font-semibold text-white">{f.q}</p>
                <p className="mt-1 text-sm text-gray-400">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <div className="mb-10 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
          <p className="font-semibold text-white">Want this tracked automatically every paycheck?</p>
          <p className="mt-1 text-sm text-gray-400">
            Paycheck Planner keeps your real budget, bills, and debt payoff plan updated as your numbers change.
          </p>
          <Link
            href="/signup"
            className="mt-4 inline-block rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-black hover:bg-emerald-400"
          >
            Try Paycheck Planner free
          </Link>
        </div>

        {/* Prev/next salary navigation */}
        <div className="flex items-center justify-between border-t border-gray-800 pt-6 text-sm">
          {prev ? (
            <Link href={`/${salarySlug(prev)}`} className="text-emerald-400 hover:underline">
              &larr; {money(prev)} salary
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/${salarySlug(next)}`} className="text-emerald-400 hover:underline">
              {money(next)} salary &rarr;
            </Link>
          ) : (
            <span />
          )}
        </div>
      </div>
    </div>
  )
}

function DebtPage({ amount }: { amount: number }) {
  const data = getDebtPageData(amount)
  if (!data) notFound()
  const { scenarios, minimumOnlyPayment, dailyInterestAtStart, monthlyInterestAtStart, targets, rateComparison, salaryFor36 } =
    data
  const t36 = targets.find((t) => t.months === 36)
  const { prev, next } = nearbyAmounts(amount, DEBT_AMOUNTS)
  const featured = featuredDebtContent(data)

  const amortizing = scenarios.filter((s) => !s.nonAmortizing)
  const minimumScenario = scenarios.find((s) => s.monthlyPayment === minimumOnlyPayment)
  const midScenario = amortizing[Math.floor(amortizing.length / 2)] ?? amortizing[0]
  const fastest = amortizing[amortizing.length - 1]
  const slowest = amortizing[0]
  const interestSaved =
    fastest && slowest && fastest !== slowest ? Math.max(0, slowest.totalInterest - fastest.totalInterest) : 0

  const faqs = [
    {
      q: `How long does it take to pay off ${money(amount)} in debt?`,
      a: midScenario
        ? `At ${money(midScenario.monthlyPayment)}/month and an assumed ${ASSUMED_APR}% APR, it takes about ${midScenario.months} months (roughly ${(midScenario.months / 12).toFixed(1)} years) to pay off ${money(amount)} in debt. Paying more each month shortens that significantly -- see the full table above.`
        : `The payoff time depends heavily on your monthly payment and interest rate -- see the payment comparison table above for ${money(amount)} in debt.`,
    },
    {
      q: `How much interest will I pay on ${money(amount)} in credit card debt?`,
      a: minimumScenario && !minimumScenario.nonAmortizing
        ? `Paying only the estimated minimum (about ${money(minimumOnlyPayment)}/month) on ${money(amount)} at ${ASSUMED_APR}% APR would cost roughly ${money(minimumScenario.totalInterest)} in total interest over ${minimumScenario.months} months. Paying more each month cuts that total dramatically.`
        : `At a minimum-only payment, ${money(amount)} at ${ASSUMED_APR}% APR may not amortize at all -- the balance can grow instead of shrinking. Paying more than the minimum each month is what actually brings the balance down.`,
    },
    ...(t36
      ? [
          {
            q: `How much do I need to pay each month to pay off ${money(amount)} in 3 years?`,
            a: `About ${money(t36.payment)} a month at ${ASSUMED_APR}% APR, with roughly ${money(t36.totalInterest)} in total interest. To finish in 2 years it takes about ${money(targets[1].payment)} a month; stretching to 5 years lowers it to about ${money(targets[3].payment)} but costs ${money(targets[3].totalInterest)} in interest.`,
          },
        ]
      : []),
    {
      q: `What is a realistic monthly payment to pay off ${money(amount)}?`,
      a: midScenario
        ? `${money(midScenario.monthlyPayment)}/month is a realistic middle-ground payment for ${money(amount)} in debt, paying it off in about ${midScenario.months} months at an assumed ${ASSUMED_APR}% APR. See the full table above for faster and slower options.`
        : `See the payment comparison table above for realistic monthly payment options on ${money(amount)} in debt.`,
    },
    {
      q: `Does paying more each month really make a big difference on ${money(amount)} in debt?`,
      a: interestSaved > 0 && fastest && slowest
        ? `Yes -- going from ${money(slowest.monthlyPayment)}/month to ${money(fastest.monthlyPayment)}/month on ${money(amount)} in debt saves about ${money(interestSaved)} in interest and finishes ${Math.max(0, slowest.months - fastest.months)} months sooner.`
        : `Yes -- a higher monthly payment always reduces both the payoff time and the total interest paid. See the table above for the exact tradeoff at ${money(amount)}.`,
    },
  ]
  faqs.push(...(featured?.faqs ?? []))

  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <FaqSchema items={faqs} />
      <div className="mx-auto max-w-3xl px-6">
        <Link href="/debt-payoff-plans" className="text-sm font-semibold text-emerald-400 hover:underline">
          &larr; All debt payoff plans
        </Link>
        <h1 className="mb-2 mt-4 text-4xl font-bold">How to Pay Off {money(amount)} in Debt</h1>
        <p className="mb-8 text-gray-400">
          See how long it takes and how much interest you&apos;ll pay on {money(amount)} in debt, compared across
          realistic monthly payment amounts at an assumed {ASSUMED_APR}% APR (a typical credit card rate). At that
          rate, {money(amount)} builds about {cents(dailyInterestAtStart)} of interest a day -- roughly{" "}
          {money(monthlyInterestAtStart)} in the first month before any of your payment reaches the balance.
        </p>

        <FeaturedSections content={featured} />

        <section className="mb-8 overflow-x-auto rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Payoff time by monthly payment</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400">
                <th className="pb-2">Monthly payment</th>
                <th className="pb-2 text-right">Time to pay off</th>
                <th className="pb-2 text-right">Total interest</th>
                <th className="pb-2 text-right">Total paid</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s) => (
                <tr key={s.monthlyPayment} className="border-t border-gray-800">
                  <td className="py-2">
                    {money(s.monthlyPayment)}
                    {s.monthlyPayment === minimumOnlyPayment && (
                      <span className="ml-2 text-xs text-gray-500">(est. minimum)</span>
                    )}
                  </td>
                  {s.nonAmortizing ? (
                    <td colSpan={3} className="py-2 text-right text-rose-400">
                      Balance grows -- payment doesn&apos;t cover interest
                    </td>
                  ) : s.capped ? (
                    <td colSpan={3} className="py-2 text-right text-amber-400">
                      Over {Math.floor(s.months / 12)} years -- essentially never at this rate
                    </td>
                  ) : (
                    <>
                      <td className="py-2 text-right font-semibold">
                        {s.months} mo ({(s.months / 12).toFixed(1)} yr)
                      </td>
                      <td className="py-2 text-right font-semibold">{money(s.totalInterest)}</td>
                      <td className="py-2 text-right font-semibold">{money(s.totalPaid)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-gray-500">
            Assumes a single balance of {money(amount)} at a constant {ASSUMED_APR}% APR with a fixed monthly payment
            -- your actual rate, fees, and balance changes will affect the real numbers. Use the free{" "}
            <Link href="/calculators/debt-payoff" className="text-emerald-400 hover:underline">
              debt payoff calculator
            </Link>{" "}
            to plug in your own rate and payment.
          </p>
        </section>

        <section className="mb-8 overflow-x-auto rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Payment needed to be debt-free by a target date</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400">
                <th className="pb-2">Debt-free in</th>
                <th className="pb-2 text-right">Monthly payment</th>
                <th className="pb-2 text-right">Total interest</th>
              </tr>
            </thead>
            <tbody>
              {targets.map((t) => (
                <tr key={t.months} className="border-t border-gray-800">
                  <td className="py-2">
                    {t.months / 12} year{t.months === 12 ? "" : "s"}
                  </td>
                  <td className="py-2 text-right font-semibold">{money(t.payment)}</td>
                  <td className="py-2 text-right font-semibold">{money(t.totalInterest)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {t36 && (
            <p className="mt-4 text-sm text-gray-400">
              {salaryFor36 && salaryFor36.amount === SALARY_AMOUNTS[0] ? (
                <>
                  The 3-year payment of {money(t36.payment)} fits inside the 20% savings-and-debt share of the budget
                  for even a{" "}
                  <Link href={`/${salarySlug(salaryFor36.amount)}`} className="text-emerald-400 hover:underline">
                    {money(salaryFor36.amount)} salary
                  </Link>{" "}
                  ({money(salaryFor36.savingsShare)} a month), so a 3-year plan is realistic on most incomes.
                </>
              ) : salaryFor36 ? (
                <>
                  The 3-year payment of {money(t36.payment)} fits inside the 20% savings-and-debt share of a budget
                  starting at about a{" "}
                  <Link href={`/${salarySlug(salaryFor36.amount)}`} className="text-emerald-400 hover:underline">
                    {money(salaryFor36.amount)} salary
                  </Link>{" "}
                  ({money(salaryFor36.savingsShare)} a month). Below that, a 3-year plan means trimming wants or
                  picking a longer target.
                </>
              ) : (
                <>
                  The 3-year payment of {money(t36.payment)} is more than the 20% savings-and-debt share of even a
                  $150,000 salary, so most people need a longer plan, a lower rate, or both.
                </>
              )}
            </p>
          )}
        </section>

        <section className="mb-8 overflow-x-auto rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">What a lower interest rate saves on {money(amount)}</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400">
                <th className="pb-2">APR (3-year plan)</th>
                <th className="pb-2 text-right">Monthly payment</th>
                <th className="pb-2 text-right">Total interest</th>
              </tr>
            </thead>
            <tbody>
              {rateComparison.map((r) => (
                <tr key={r.apr} className="border-t border-gray-800">
                  <td className="py-2">
                    {r.apr}%{r.apr === ASSUMED_APR && <span className="ml-2 text-xs text-gray-500">(assumed above)</span>}
                  </td>
                  <td className="py-2 text-right font-semibold">{money(r.payment)}</td>
                  <td className="py-2 text-right font-semibold">{money(r.totalInterest)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-gray-500">
            Lower rates usually come from a consolidation loan, a balance transfer, or asking your card issuer for a
            reduction. Check fees and the rate after any promotional period before switching.
          </p>
        </section>

        <section className="mb-10 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-4 text-xl font-bold">Frequently asked questions</h2>
          <div className="space-y-5">
            {faqs.map((f) => (
              <div key={f.q}>
                <p className="font-semibold text-white">{f.q}</p>
                <p className="mt-1 text-sm text-gray-400">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
          <h2 className="mb-3 text-xl font-bold">Keep learning</h2>
          <div className="space-y-2 text-sm">
            <Link
              href="/university/debt/calculating-your-real-debt-free-date"
              className="block text-emerald-400 hover:underline"
            >
              Calculating your real debt-free date &rarr;
            </Link>
            <Link
              href="/university/debt/finding-extra-money-for-principal"
              className="block text-emerald-400 hover:underline"
            >
              Finding extra money for principal &rarr;
            </Link>
          </div>
        </section>

        <div className="mb-10 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
          <p className="font-semibold text-white">Have more than one debt?</p>
          <p className="mt-1 text-sm text-gray-400">
            Paycheck Planner compares{" "}
            <Link href="/university/debt/debt-snowball-vs-debt-avalanche" className="text-white underline hover:text-emerald-300">
              Snowball vs. Avalanche
            </Link>{" "}
            across all your real debts and builds your full payoff plan automatically.
          </p>
          <Link
            href="/signup"
            className="mt-4 inline-block rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-black hover:bg-emerald-400"
          >
            Try Paycheck Planner free
          </Link>
        </div>

        <div className="flex items-center justify-between border-t border-gray-800 pt-6 text-sm">
          {prev ? (
            <Link href={`/${debtSlug(prev)}`} className="text-emerald-400 hover:underline">
              &larr; {money(prev)} in debt
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/${debtSlug(next)}`} className="text-emerald-400 hover:underline">
              {money(next)} in debt &rarr;
            </Link>
          ) : (
            <span />
          )}
        </div>
      </div>
    </div>
  )
}

export default async function ProgrammaticSeoPage({
  params,
}: {
  params: Promise<{ pseoSlug: string }>
}) {
  const { pseoSlug } = await params

  const salaryAmount = parseSalarySlug(pseoSlug)
  if (salaryAmount !== null) return <SalaryPage amount={salaryAmount} />

  const debtAmount = parseDebtSlug(pseoSlug)
  if (debtAmount !== null) return <DebtPage amount={debtAmount} />

  notFound()
}
