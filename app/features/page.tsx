import Link from "next/link"
import { FEATURE_GUIDE, type GuidePlan } from "@/lib/featureGuide"

// Server component (Nov 29 2026 rewrite). The old page listed four features
// from the original launch -- bill photo scan, a dashboard, a payoff
// calculator and "AI Recommendations (Premium)", a tier that no longer
// exists -- and never mentioned Safe to Spend, Paycheck Shield, Survival
// Mode or Autopilot, which are what actually set the app apart. Plan labels
// live in lib/featureGuide.ts (Nov 30 2026), which the pricing table also
// reads, and mirror lib/permissions.ts. Title, description and
// canonical live in ./layout.tsx. English only for now: the old per-feature
// i18n keys described features that are gone, so they were not carried over.

const PLAN_STYLES: Record<GuidePlan, string> = {
  Free: "border-green-500/40 bg-green-500/10 text-green-300",
  Momentum: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  Accelerate: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  Autopilot: "border-amber-500/40 bg-amber-500/10 text-amber-300",
}

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <div className="mx-auto max-w-6xl px-6">
        <h1 className="mb-4 text-4xl font-bold">Everything Paycheck Planner does, one paycheck at a time</h1>
        <p className="mb-6 max-w-3xl text-lg text-gray-300">
          Paycheck Planner is a budgeting and debt payoff app built around your pay schedule. It knows which
          bills land before your next payday, what is truly safe to spend today, and when you will be debt-free.
        </p>
        <p className="mb-10 max-w-3xl text-sm text-gray-400">
          Each feature is labeled with the plan that includes it. Everything in a lower plan is included in the
          plans above it, and the Free plan needs no card.
        </p>

        <nav aria-label="Feature sections" className="mb-12 flex flex-wrap gap-2">
          {FEATURE_GUIDE.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-full border border-gray-700 px-4 py-1.5 text-sm text-gray-300 hover:border-green-500 hover:text-white"
            >
              {s.title}
            </a>
          ))}
        </nav>

        {FEATURE_GUIDE.map((section) => (
          <section key={section.id} id={section.id} className="mb-14 scroll-mt-24">
            <h2 className="mb-2 text-3xl font-bold">{section.title}</h2>
            <p className="mb-6 max-w-3xl text-gray-300">{section.intro}</p>
            <div className="grid gap-6 md:grid-cols-2">
              {section.features.map((f) => (
                <div key={f.name} className="rounded-lg border border-gray-700 bg-[#0f172a] p-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xl font-bold">{f.name}</h3>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PLAN_STYLES[f.plan]}`}>
                      {f.plan}
                    </span>
                  </div>
                  <p className="text-gray-300">{f.body}</p>
                  {f.href && (
                    <Link href={f.href} className="mt-3 inline-block text-sm font-semibold text-green-400 hover:text-green-300">
                      {`Open ${f.name}`}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}

        <section className="mb-12 rounded-lg border border-green-500/30 bg-gradient-to-r from-green-500/10 to-blue-500/10 p-8">
          <h2 className="mb-6 text-2xl font-bold">Built to be trusted with your money data</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="mb-2 text-lg font-bold text-green-400">Private by default</h3>
              <p className="text-gray-300">
                Your data is encrypted and never sold. Bank connections are optional, and you can disconnect them
                or delete your account at any time.
              </p>
            </div>
            <div>
              <h3 className="mb-2 text-lg font-bold text-blue-400">Two-factor sign-in</h3>
              <p className="text-gray-300">Protect your account with an authenticator app or an emailed code.</p>
            </div>
            <div>
              <h3 className="mb-2 text-lg font-bold text-purple-400">Phone or computer</h3>
              <p className="text-gray-300">
                Use it in any browser or in the mobile app. Your plan stays in sync wherever you sign in.
              </p>
            </div>
          </div>
        </section>

        <div className="rounded-lg border border-gray-700 bg-[#0f172a] p-8 text-center">
          <h2 className="mb-4 text-2xl font-bold">Start with your next paycheck</h2>
          <p className="mb-6 text-gray-300">
            Add your income and bills on the Free plan and see your Safe to Spend number in a few minutes.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="inline-block rounded-lg bg-green-500 px-8 py-3 font-bold text-black transition hover:bg-green-600"
            >
              Start free
            </Link>
            <Link
              href="/pricing"
              className="inline-block rounded-lg border border-gray-600 px-8 py-3 font-bold text-white transition hover:border-green-500"
            >
              Compare plans
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
