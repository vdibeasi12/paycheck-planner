import Link from "next/link"
import { FEATURED_SALARY_AMOUNTS, FEATURED_DEBT_AMOUNTS } from "@/lib/pseoFeatured"
import { salarySlug, debtSlug } from "@/lib/pseoPages"

// Jan 2 2027: links from the homepage to the free guides that already get
// search impressions, so Google sees them as important pages of the site
// (Search Console counted almost no internal links to them). Plain links,
// rendered in the page's HTML.
const ARTICLES = [
  { href: "/blog/how-much-can-i-spend-before-payday", label: "How much can I spend before payday?" },
  { href: "/blog/how-long-to-pay-off-credit-card-debt", label: "How long will it take to pay off my credit card?" },
  { href: "/blog/budgeting-biweekly-paycheck-monthly-bills", label: "Budgeting biweekly pay for monthly bills" },
  { href: "/blog/50-30-20-budget-rule-explained", label: "The 50/30/20 budget rule, explained" },
]

const usd = (n: number) => "$" + n.toLocaleString("en-US")

export default function PopularGuides() {
  return (
    <section className="relative z-10 max-w-5xl mx-auto px-6 py-16 md:py-20">
      <h2 className="text-2xl md:text-3xl font-extrabold text-center">Free money guides</h2>
      <p className="mt-2 text-center text-gray-400">Real numbers for real paychecks. No sign-up needed.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-green-500">Budget by salary</h3>
          <ul className="mt-3 space-y-2">
            {FEATURED_SALARY_AMOUNTS.map((a) => (
              <li key={a}>
                <Link href={`/${salarySlug(a)}`} className="text-gray-300 hover:text-white hover:underline">
                  Budget on a {usd(a)} salary
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-green-500">Pay off debt</h3>
          <ul className="mt-3 space-y-2">
            {FEATURED_DEBT_AMOUNTS.map((a) => (
              <li key={a}>
                <Link href={`/${debtSlug(a)}`} className="text-gray-300 hover:text-white hover:underline">
                  How to pay off {usd(a)} in debt
                </Link>
              </li>
            ))}
            <li>
              <Link href="/debt-payoff-calculator" className="text-gray-300 hover:text-white hover:underline">
                Debt payoff calculator
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-green-500">Popular articles</h3>
          <ul className="mt-3 space-y-2">
            {ARTICLES.map((a) => (
              <li key={a.href}>
                <Link href={a.href} className="text-gray-300 hover:text-white hover:underline">
                  {a.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/blog" className="font-semibold text-green-500 hover:underline">
                All articles
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
