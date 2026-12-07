import type { Metadata } from "next"
import Link from "next/link"
import { Scale, ArrowRight } from "lucide-react"
import { COMPARISONS } from "@/lib/comparisons"

export const metadata: Metadata = {
  title: "Paycheck Planner vs. Other Budgeting Apps - Honest Comparisons",
  description:
    "Honest, feature-by-feature comparisons of Paycheck Planner against YNAB, EveryDollar, Rocket Money, and Goodbudget -- including who each app is actually best for.",
  alternates: {
    canonical: "/compare",
  },
}

export default function CompareIndexPage() {
  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <div className="mx-auto max-w-4xl px-6">
        <h1 className="mb-3 text-4xl font-bold">Paycheck Planner vs. Other Budgeting Apps</h1>
        <p className="mb-10 text-gray-400">
          Every budgeting app is a fit for someone. Here's an honest, side-by-side look at how
          Paycheck Planner compares -- including who's actually better served by the other
          option.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {COMPARISONS.map((c) => (
            <Link
              key={c.slug}
              href={`/compare/${c.slug}`}
              className="flex items-start gap-4 rounded-2xl border border-gray-800 bg-[#0f172a] p-6 transition hover:border-gray-700"
            >
              <Scale size={24} className="mt-0.5 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold text-white">Paycheck Planner vs. {c.name}</p>
                <p className="mt-1 text-sm text-gray-400">{c.tagline}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Dec 7 2026: the hub was ~95 words of real text, one of the pages
            Search Console left "Crawled - currently not indexed." This adds a
            plain summary of who each app suits, read from the same
            lib/comparisons.ts entries the detail pages use, so it can't drift. */}
        <section className="mt-12">
          <h2 className="mb-3 text-2xl font-bold">Which app fits which person</h2>
          <p className="mb-6 text-gray-400">
            The right budgeting app depends on how you think about money. Some people want to sort every dollar into
            categories each month. Others mainly want to know whether this paycheck covers the bills due before the
            next one, and when their debt will be gone. Here is the short version of each comparison.
          </p>
          <div className="space-y-4">
            {COMPARISONS.map((c) => (
              <div key={c.slug} className="rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
                <h3 className="font-semibold text-white">
                  {c.name} or Paycheck Planner?
                </h3>
                <p className="mt-2 text-sm text-gray-300">
                  <span className="font-semibold text-white">Choose {c.name} if you are: </span>
                  {c.bestForCompetitor}
                </p>
                <p className="mt-2 text-sm text-gray-300">
                  <span className="font-semibold text-white">Choose Paycheck Planner if you are: </span>
                  {c.bestForPaycheckPlanner}
                </p>
                <Link href={`/compare/${c.slug}`} className="mt-3 inline-block text-sm font-semibold text-emerald-400 hover:underline">
                  Full Paycheck Planner vs. {c.name} comparison
                </Link>
              </div>
            ))}
          </div>
        </section>

        <Link
          href="/best-budgeting-apps-paycheck-to-paycheck"
          className="mt-8 flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 transition hover:border-emerald-500/50"
        >
          <div>
            <p className="font-semibold text-white">
              Best Budgeting Apps for Paycheck-to-Paycheck Living
            </p>
            <p className="mt-1 text-sm text-gray-400">
              A roundup of all of the above, for people specifically budgeting between paychecks.
            </p>
          </div>
          <ArrowRight size={20} className="shrink-0 text-emerald-400" />
        </Link>
      </div>
    </div>
  )
}
