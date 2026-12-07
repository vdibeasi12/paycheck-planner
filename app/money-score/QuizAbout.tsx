// app/money-score/QuizAbout.tsx
//
// Dec 7 2026. The quiz itself is a client component, so the server-rendered
// HTML Google read for /money-score was 34 words -- one of the pages Search
// Console listed as "Crawled - currently not indexed." This adds a plain,
// server-rendered explanation under the quiz: what it checks (straight from
// the real question list), how the score works (straight from the real
// scoring bands), and a short FAQ. Nothing here is a second copy of the
// quiz's logic -- the categories, questions and band cut-offs are read from
// lib/money-score.ts, so this can never describe a different quiz.

import Link from "next/link"
import {
  MONEY_SCORE_QUESTIONS,
  CATEGORY_LABELS,
  CATEGORY_TIPS,
  getScoreBand,
  type MoneyScoreCategory,
} from "@/lib/money-score"

// Lowest score in each band, read from getScoreBand itself.
function bandFloors(): Array<{ label: string; from: number; to: number }> {
  const out: Array<{ label: string; from: number; to: number }> = []
  let current = getScoreBand(100).label
  let to = 100
  for (let s = 100; s >= 0; s--) {
    const label = getScoreBand(s).label
    if (label !== current) {
      out.push({ label: current, from: s + 1, to })
      current = label
      to = s
    }
  }
  out.push({ label: current, from: 0, to })
  return out
}

export const QUIZ_FAQS = [
  {
    q: "Do I need an account to take the Money Quiz?",
    a: "No. Answer the questions and your score shows up right away, with a link you can come back to or share. Adding your email is optional and only needed if you want the full improvement plan sent to you.",
  },
  {
    q: "How long does the quiz take?",
    a: `About two minutes. There are ${MONEY_SCORE_QUESTIONS.length} multiple-choice questions and no math to do.`,
  },
  {
    q: "Does the quiz look at my bank account or credit?",
    a: "No. It only uses the answers you give. Nothing is connected to your bank and nothing touches your credit report.",
  },
  {
    q: "What should I do with my score?",
    a: "Look at your lowest category first -- that's where a small change moves your score the most. Each category comes with one concrete next step, like automating a transfer the day after payday or listing every debt with its interest rate.",
  },
]

export default function QuizAbout() {
  const byCategory = new Map<MoneyScoreCategory, string[]>()
  for (const q of MONEY_SCORE_QUESTIONS) {
    const list = byCategory.get(q.category) ?? []
    list.push(q.prompt)
    byCategory.set(q.category, list)
  }
  const bands = bandFloors()

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: QUIZ_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pb-16 text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <section className="mb-10">
        <h2 className="mb-3 text-2xl font-bold">What the Money Quiz checks</h2>
        <p className="mb-6 text-gray-300">
          The quiz looks at the habits that decide whether a paycheck stretches to the next one: whether every dollar has a
          job, whether savings happen automatically, how much of your income debt takes, and whether bills ever slip. Each
          area below gets its own score, so you can see exactly which one is holding the total down.
        </p>
        <div className="space-y-4">
          {Array.from(byCategory.entries()).map(([cat, prompts]) => (
            <div key={cat} className="rounded-2xl border border-gray-800 bg-[#0f172a] p-5">
              <h3 className="font-semibold text-white">{CATEGORY_LABELS[cat]}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-400">
                {prompts.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-gray-300">
                <span className="font-semibold text-emerald-400">If this is your lowest area: </span>
                {CATEGORY_TIPS[cat]}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-2xl font-bold">How your score works</h2>
        <p className="mb-4 text-gray-300">
          Every answer is worth points, and your score is the share of the possible points you earned, out of 100. Each
          category is scored the same way, so a strong total can still hide one weak spot.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-gray-800 bg-[#0f172a]">
          <table className="w-full text-left text-sm">
            <thead className="text-gray-400">
              <tr>
                <th className="px-5 py-3 font-semibold">Score</th>
                <th className="px-5 py-3 font-semibold">Rating</th>
              </tr>
            </thead>
            <tbody>
              {bands.map((b) => (
                <tr key={b.label} className="border-t border-gray-800 text-gray-300">
                  <td className="px-5 py-3">
                    {b.from} - {b.to}
                  </td>
                  <td className="px-5 py-3">{b.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-10">
        <h2 className="mb-4 text-2xl font-bold">Questions about the quiz</h2>
        <div className="space-y-5">
          {QUIZ_FAQS.map((f) => (
            <div key={f.q}>
              <p className="font-semibold text-white">{f.q}</p>
              <p className="mt-1 text-sm text-gray-400">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="text-sm text-gray-400">
        Want the numbers behind the habits? Try the free{" "}
        <Link href="/calculators/safe-to-spend" className="text-emerald-400 hover:underline">
          Safe to Spend calculator
        </Link>{" "}
        or the{" "}
        <Link href="/calculators/debt-payoff" className="text-emerald-400 hover:underline">
          debt payoff calculator
        </Link>
        , or start with the{" "}
        <Link href="/university/budgeting/why-paycheck-based-budgeting-works" className="text-emerald-400 hover:underline">
          free budgeting course
        </Link>
        .
      </p>
    </div>
  )
}
