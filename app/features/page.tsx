import Link from "next/link"

// Server component (Nov 29 2026 rewrite). The old page listed four features
// from the original launch -- bill photo scan, a dashboard, a payoff
// calculator and "AI Recommendations (Premium)", a tier that no longer
// exists -- and never mentioned Safe to Spend, Paycheck Shield, Survival
// Mode or Autopilot, which are what actually set the app apart. Plan labels
// below mirror lib/permissions.ts and FEATURE_GROUPS in lib/plans.ts; if a
// gate moves there, update the matching `plan` here. Title, description and
// canonical live in ./layout.tsx. English only for now: the old per-feature
// i18n keys described features that are gone, so they were not carried over.

type Feature = {
  name: string
  plan: "Free" | "Momentum" | "Accelerate" | "Autopilot"
  body: string
  href?: string
}

type Section = {
  id: string
  title: string
  intro: string
  features: Feature[]
}

const SECTIONS: Section[] = [
  {
    id: "spend",
    title: "Know what you can actually spend",
    intro:
      "Your bank balance is not your spending money. Part of it already belongs to rent, a car payment or a card that is due before your next paycheck lands.",
    features: [
      {
        name: "Safe to Spend",
        plan: "Free",
        body:
          "One number: what you can spend today without coming up short before your next paycheck. Paycheck Planner lines up every bill, debt payment and deposit in date order, finds the tightest day ahead, and shows you exactly how it got there. If you split bills across two checking accounts, each account gets its own number.",
        href: "/safe-to-spend",
      },
      {
        name: "Extra toward debt",
        plan: "Free",
        body:
          "Two answers on the same screen: how much you can safely send to a debt today, and how much you can keep sending every month without running an account dry.",
        href: "/safe-to-spend",
      },
      {
        name: "Survival Mode",
        plan: "Free",
        body:
          "For the weeks when money is tight: just the numbers you need until your next paycheck, with nothing else on the screen.",
        href: "/survival-mode",
      },
      {
        name: "Paycheck Shield",
        plan: "Free",
        body:
          "A score that stress-tests your plan against real life, such as a smaller paycheck or a surprise bill, so you can see how much room you have before something goes wrong.",
        href: "/paycheck-shield",
      },
    ],
  },
  {
    id: "bills",
    title: "Plan bills around paydays",
    intro:
      "Most budgeting apps think in calendar months. Paychecks do not arrive that way, so Paycheck Planner plans one paycheck at a time.",
    features: [
      {
        name: "Bills and paychecks",
        plan: "Free",
        body:
          "Add weekly, biweekly, semi-monthly or monthly income and see which bills each paycheck has to cover. Mark a bill paid early and the plan updates around it.",
        href: "/bills-debts",
      },
      {
        name: "Calendar and 30-day view",
        plan: "Free",
        body:
          "Every payday, due date and payment on one calendar, plus a list of what is coming up in the next 30 days.",
        href: "/calendar",
      },
      {
        name: "Plan Drift",
        plan: "Free",
        body:
          "A check-in that answers one question: are you still following the plan you started this pay period with?",
        href: "/plan-drift",
      },
      {
        name: "Camera bill and paycheck capture",
        plan: "Accelerate",
        body:
          "Take a photo of a bill or pay stub and the details are filled in for you, ready to review before anything is saved.",
      },
      {
        name: "Statement import",
        plan: "Accelerate",
        body: "Import a bank statement as a PDF or CSV instead of typing transactions in by hand.",
      },
    ],
  },
  {
    id: "debt",
    title: "Pay off debt faster",
    intro:
      "See a real debt-free date, then see how much sooner you get there with a better order and a little extra each month.",
    features: [
      {
        name: "Debt tracking",
        plan: "Free",
        body:
          "Track balances, APRs, minimum payments and due dates. Free covers up to 3 debts, Momentum up to 10, and Accelerate and Autopilot are unlimited.",
        href: "/bills-debts",
      },
      {
        name: "Snowball and Avalanche payoff",
        plan: "Accelerate",
        body:
          "Compare smallest-balance-first and highest-interest-first side by side, with the months and total interest each one costs you.",
        href: "/debt-payoff-calculator",
      },
      {
        name: "Charts",
        plan: "Momentum",
        body: "Watch balances fall and net worth climb over time instead of reading a list of numbers.",
      },
      {
        name: "PDF reports",
        plan: "Accelerate",
        body: "Export your bills, debts and payoff plan as a clean PDF to keep or share.",
      },
    ],
  },
  {
    id: "autopilot",
    title: "Let the plan run itself",
    intro:
      "Connect your accounts and Paycheck Planner keeps your numbers current without you typing them in.",
    features: [
      {
        name: "Automatic credit card sync",
        plan: "Autopilot",
        body:
          "Link your cards and loans to import balances, APRs and minimum payments automatically, refreshed every day.",
      },
      {
        name: "Plan Autopilot",
        plan: "Autopilot",
        body: "Your next paycheck plan, drafted before the paycheck arrives.",
        href: "/paycheck-autopilot",
      },
      {
        name: "Recurring-charge detector",
        plan: "Autopilot",
        body: "Finds the subscriptions and repeat charges you may have forgotten you are paying for.",
      },
    ],
  },
  {
    id: "learn",
    title: "Get help and stay motivated",
    intro: "Tools for understanding your money, not just tracking it.",
    features: [
      {
        name: "AI Money Assistant",
        plan: "Accelerate",
        body:
          "Like having a CFO in your pocket. Ask \"Can I afford this?\", \"What's due before payday?\" or \"How do I get out of debt faster?\" and get answers worked out from your own balances, paychecks, bills and debts -- the same numbers you see in the app. It asks your permission before using your data.",
      },
      {
        name: "Paycheck Planner University",
        plan: "Free",
        body:
          "Six short courses on paycheck budgeting, debt, saving, credit and financial freedom, written for people living paycheck to paycheck.",
        href: "/university",
      },
      {
        name: "Money Score",
        plan: "Free",
        body: "A quick quiz that scores where your money stands today and points to the first thing worth fixing.",
        href: "/money-score",
      },
    ],
  },
]

const PLAN_STYLES: Record<Feature["plan"], string> = {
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
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-full border border-gray-700 px-4 py-1.5 text-sm text-gray-300 hover:border-green-500 hover:text-white"
            >
              {s.title}
            </a>
          ))}
        </nav>

        {SECTIONS.map((section) => (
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
