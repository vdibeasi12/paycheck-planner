import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CALCULATORS, getCalculatorMeta } from "@/lib/calculators"
import { getAllPosts } from "@/lib/blog"
import { getLesson } from "@/lib/university"
import { getCalculatorGuide } from "@/lib/calculatorGuides"
import { FEATURED_SALARY_AMOUNTS, FEATURED_DEBT_AMOUNTS } from "@/lib/pseoFeatured"
import { salarySlug, debtSlug, money } from "@/lib/pseoPages"

// Dec 7 2026: the six indexable salary/debt guides (lib/pseoFeatured.ts) had
// only 1-4 internal links each. Each calculator that answers the same
// question now points at them as worked examples.
const SALARY_EXAMPLE_CALCS = new Set(["paycheck", "50-30-20-budget", "biweekly-budget", "monthly-budget", "safe-to-spend"])
const DEBT_EXAMPLE_CALCS = new Set(["debt-payoff", "emergency-fund"])
import FaqSchema from "@/app/components/FaqSchema"
import PaycheckCalculator from "@/app/components/calculators/PaycheckCalculator"
import FiftyThirtyTwentyCalculator from "@/app/components/calculators/FiftyThirtyTwentyCalculator"
import BiweeklyBudgetCalculator from "@/app/components/calculators/BiweeklyBudgetCalculator"
import DebtPayoffCalculator from "@/app/components/calculators/DebtPayoffCalculator"
import SavingsGoalCalculator from "@/app/components/calculators/SavingsGoalCalculator"
import MonthlyBudgetCalculator from "@/app/components/calculators/MonthlyBudgetCalculator"
import EmergencyFundCalculator from "@/app/components/calculators/EmergencyFundCalculator"
import SafeToSpendCalculator from "@/app/components/calculators/SafeToSpendCalculator"

const COMPONENTS: Record<string, React.ComponentType> = {
  "safe-to-spend": SafeToSpendCalculator,
  paycheck: PaycheckCalculator,
  "50-30-20-budget": FiftyThirtyTwentyCalculator,
  "biweekly-budget": BiweeklyBudgetCalculator,
  "debt-payoff": DebtPayoffCalculator,
  "savings-goal": SavingsGoalCalculator,
  "monthly-budget": MonthlyBudgetCalculator,
  "emergency-fund": EmergencyFundCalculator,
}

export function generateStaticParams() {
  return CALCULATORS.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const meta = getCalculatorMeta(slug)
  if (!meta) return {}
  return {
    title: `${meta.title} - Paycheck Planner`,
    description: meta.seoDescription,
    alternates: {
      canonical: `/calculators/${meta.slug}`,
    },
  }
}

export default async function CalculatorPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const meta = getCalculatorMeta(slug)
  const Component = COMPONENTS[slug]
  if (!meta || !Component) notFound()
  const guide = getCalculatorGuide(slug)

  // Reverse of the link added on each blog post (see app/blog/[slug]/page.tsx)
  // -- posts that point readers to this calculator also get linked back from
  // it, so the two content types reinforce each other instead of sitting in
  // isolation.
  const relatedPosts = getAllPosts()
    .filter((p) => p.relatedCalculator === slug)
    .slice(0, 3)

  // Reverse of the "Try it" link we add on each University lesson (see
  // app/university/[course]/[lesson]/page.tsx) -- same relatedLessons idea
  // as relatedCalculator above, just for University instead of the blog.
  const relatedLessons = (meta.relatedLessons ?? [])
    .map(({ course, lesson }) => getLesson(course, lesson))
    .filter((found): found is NonNullable<typeof found> => Boolean(found))

  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <div className="mx-auto max-w-2xl px-6">
        <Link href="/calculators" className="text-sm font-semibold text-emerald-400 hover:underline">
          &larr; All calculators
        </Link>
        <h1 className="mb-2 mt-4 text-3xl font-bold">{meta.title}</h1>
        <p className="mb-8 text-gray-400">{meta.description}</p>

        <Component />

        {/* Dec 1 2026: server-rendered guide (lib/calculatorGuides.ts) so the
            page has real, page-specific text for search engines and for
            people who want to know how the number is worked out. */}
        {guide && (
          <div className="mt-10 space-y-8 text-gray-300">
            <FaqSchema items={guide.faqs} />
            <section>
              <h2 className="mb-3 text-2xl font-bold text-white">How the {meta.shortTitle.toLowerCase()} calculator works</h2>
              <div className="space-y-3 leading-relaxed">
                {guide.howItWorks.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
              </div>
            </section>
            <section className="rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
              <h2 className="mb-3 text-xl font-bold text-white">{guide.example.title}</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {guide.example.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
              <p className="mt-3 font-semibold text-white">{guide.example.result}</p>
            </section>
            <section>
              <h2 className="mb-3 text-xl font-bold text-white">Tips</h2>
              <ul className="list-disc space-y-2 pl-5">
                {guide.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="mb-3 text-xl font-bold text-white">Frequently asked questions</h2>
              <div className="space-y-5">
                {guide.faqs.map((f) => (
                  <div key={f.q}>
                    <h3 className="font-semibold text-white">{f.q}</h3>
                    <p className="mt-1 text-sm text-gray-400">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
          <p className="font-semibold text-white">Want this handled automatically every paycheck?</p>
          <p className="mt-1 text-sm text-gray-400">
            Paycheck Planner does this math for you and keeps it updated as your bills and income
            change.
          </p>
          <Link
            href="/signup"
            className="mt-4 inline-block rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-black hover:bg-emerald-400"
          >
            Try Paycheck Planner free
          </Link>
        </div>

        {(SALARY_EXAMPLE_CALCS.has(meta.slug) || DEBT_EXAMPLE_CALCS.has(meta.slug)) && (
          <div className="mt-10">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Worked examples</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {(SALARY_EXAMPLE_CALCS.has(meta.slug)
                ? FEATURED_SALARY_AMOUNTS.map((a) => ({ href: `/${salarySlug(a)}`, label: `Budget on a ${money(a)} salary` }))
                : FEATURED_DEBT_AMOUNTS.map((a) => ({ href: `/${debtSlug(a)}`, label: `Paying off ${money(a)} in debt` }))
              ).map((x) => (
                <Link
                  key={x.href}
                  href={x.href}
                  className="block rounded-xl border border-gray-800 bg-[#0f172a] p-4 text-sm font-semibold text-white transition hover:border-gray-700"
                >
                  {x.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {relatedLessons.length > 0 && (
          <div className="mt-10">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              Learn more in Paycheck Planner University
            </p>
            <div className="space-y-3">
              {relatedLessons.map(({ course, lesson }) => (
                <Link
                  key={`${course.slug}/${lesson.slug}`}
                  href={`/university/${course.slug}/${lesson.slug}`}
                  className="block rounded-xl border border-gray-800 bg-[#0f172a] p-4 transition hover:border-gray-700"
                >
                  <p className="font-semibold text-white">{lesson.title}</p>
                  <p className="mt-1 text-sm text-gray-400">{lesson.summary}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {relatedPosts.length > 0 && (
          <div className="mt-10">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              Related reading
            </p>
            <div className="space-y-3">
              {relatedPosts.map((p) => (
                <Link
                  key={p.slug}
                  href={`/blog/${p.slug}`}
                  className="block rounded-xl border border-gray-800 bg-[#0f172a] p-4 transition hover:border-gray-700"
                >
                  <p className="font-semibold text-white">{p.title}</p>
                  <p className="mt-1 text-sm text-gray-400">{p.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
