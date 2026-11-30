"use client"

// app/how-it-works/page.tsx
//
// Nov 30 2026 (Vince: the "How it works" tab "is just the home page ... it
// should look professional and organized"). Its own page now: the three
// setup steps in detail, then the same example household the homepage uses
// (lib/homeSample.ts), run through the app's own engines, so every number
// shown is one the app would really produce. Then what keeps working during
// the pay period (the reminders built in Phases 3-4), what the app does and
// does not need from you, and one call to action.
//
// Plan labels follow lib/featureGuide.ts: Safe to Spend, Paycheck Shield and
// Plan Drift are Free; snowball/avalanche payoff is Accelerate; automatic
// account sync is Autopilot. English only for now, like /features.
//
// Same date trick as the homepage: the server renders a fixed day and a
// layout effect swaps in the visitor's today before paint, so the example's
// dates are always current and there is no hydration mismatch.

import { useLayoutEffect, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Wallet,
  ReceiptText,
  CalendarCheck,
  BellRing,
  AlertTriangle,
  Mail,
  Trophy,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react"
import { buildHomeSample, formatUsd, HOME_SAMPLE_SERVER_DATE, SAMPLE_PAYCHECK } from "@/lib/homeSample"
import SafeToSpendShowcase from "@/app/components/home/SafeToSpendShowcase"
import PaycheckAllocation from "@/app/components/home/PaycheckAllocation"
import DebtPayoffMoment from "@/app/components/home/DebtPayoffMoment"
import { trackCta } from "@/lib/trackClient"

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

type Step = { n: string; icon: LucideIcon; title: string; body: string; points: string[] }

const STEPS: Step[] = [
  {
    n: "01",
    icon: Wallet,
    title: "Add your paychecks",
    body: "Enter what you take home and when you get paid. Paycheck Planner lays out every payday for the months ahead.",
    points: ["Weekly, every other week, twice a month or monthly", "More than one job or income? Add each one", "Takes about a minute"],
  },
  {
    n: "02",
    icon: ReceiptText,
    title: "Add bills, debts and your balance",
    body: "Each bill and debt payment is matched to the paycheck that has to cover it, by its due date. Your checking balance tells the app where you are starting from.",
    points: ["Rent, utilities, subscriptions, loans, cards", "Interest rates and minimums for every debt", "No bank login needed to get started"],
  },
  {
    n: "03",
    icon: CalendarCheck,
    title: "Follow the plan, paycheck by paycheck",
    body: "Every paycheck shows what it covers, what goes to debt and savings, and what is left that is truly safe to spend.",
    points: ["Safe to Spend updates as you mark bills paid", "Paycheck Shield flags a paycheck before it runs short", "Your debt-free date moves as you pay down"],
  },
]

type Reminder = { icon: LucideIcon; title: string; body: string }

const REMINDERS: Reminder[] = [
  {
    icon: BellRing,
    title: "Payday reminder",
    body: "Before payday (one day ahead by default, or the day you choose): how much is landing, what it has to cover before the next one, and what is projected safe to spend.",
  },
  {
    icon: AlertTriangle,
    title: "Heads-up when a paycheck looks short",
    body: "Five days ahead, if the bills due before your next payday add up to more than you will have, with time left to move a payment or set money aside.",
  },
  {
    icon: Mail,
    title: "Weekly summary",
    body: "Sunday morning: Safe to Spend, what is due this week, your Paycheck Shield score, your debts and your goals, in one email.",
  },
  {
    icon: Trophy,
    title: "Debt milestones",
    body: "A notification when you pay a debt down by half, pay one off, and when you are completely debt-free.",
  },
]

type Trust = { icon: LucideIcon; title: string; body: string }

const TRUST: Trust[] = [
  {
    icon: KeyRound,
    title: "Starts with what you enter",
    body: "No bank login is needed. Type in your paychecks, bills, debts and balance, and the plan is built from those.",
  },
  {
    icon: RefreshCw,
    title: "Account sync when you want it",
    body: "On the Autopilot plan, connected accounts keep card balances and charges up to date automatically.",
  },
  {
    icon: ShieldCheck,
    title: "AI only with your permission",
    body: "The AI Money Assistant sees a summary of your numbers only after you allow it, and you can stop sharing at any time.",
  },
]

function SectionHeading({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center md:mb-14">
      <div className="mb-4 text-sm font-bold uppercase tracking-wider text-green-500">{eyebrow}</div>
      <h2 className="mb-4 text-[30px] font-extrabold leading-[1.08] md:text-[42px]">{title}</h2>
      {desc && <p className="text-lg leading-relaxed text-gray-300">{desc}</p>}
    </div>
  )
}

export default function HowItWorksPage() {
  const [sampleToday, setSampleToday] = useState<Date>(HOME_SAMPLE_SERVER_DATE)
  useIsoLayoutEffect(() => {
    setSampleToday(new Date())
  }, [])
  const sample = useMemo(() => buildHomeSample(sampleToday), [sampleToday])

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#020617] text-white">
      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-4xl px-6 pb-16 pt-12 text-center md:pb-20 md:pt-16">
        <div className="mb-4 text-sm font-bold uppercase tracking-wider text-green-500">How it works</div>
        <h1 className="mb-6 text-[38px] font-extrabold leading-[1.04] tracking-tight md:text-[54px]">
          Plan every paycheck before it lands.
        </h1>
        <p className="mx-auto mb-9 max-w-2xl text-lg leading-relaxed text-gray-300 md:text-xl">
          Paycheck Planner puts your paydays, bills and debts on one timeline. Three steps to set up, and from then on
          you always know what each paycheck has to cover and what is truly safe to spend.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/signup"
            onClick={() => trackCta("how_it_works_top")}
            className="inline-flex w-full items-center justify-center rounded-xl bg-green-500 px-7 py-4 text-base font-bold text-black transition hover:bg-green-600 sm:w-auto"
          >
            Start free
          </Link>
          <Link
            href="/features"
            className="inline-flex w-full items-center justify-center rounded-xl border border-gray-700 px-7 py-4 text-base font-semibold text-white transition hover:border-gray-500 sm:w-auto"
          >
            See all features
          </Link>
        </div>
        <p className="mt-4 text-sm text-gray-400">Free plan, no card needed.</p>
      </section>

      {/* The three steps */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-16 md:py-20" aria-labelledby="steps-heading">
        <h2 id="steps-heading" className="sr-only">
          Three steps to set up
        </h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="flex flex-col rounded-2xl border border-gray-800 bg-[#0f172a] p-7">
              <div className="mb-5 flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-green-500/20 bg-green-500/10">
                  <s.icon className="text-green-400" size={20} aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold tracking-wide text-gray-500">Step {s.n}</span>
              </div>
              <h3 className="mb-3 text-xl font-bold md:text-2xl">{s.title}</h3>
              <p className="mb-5 leading-relaxed text-gray-300">{s.body}</p>
              <ul className="mt-auto space-y-2 border-t border-gray-800 pt-5">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-2 text-sm text-gray-400">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-green-500" aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* The example household, through the app's own engines. A short
          note rather than another big heading: each showcase below carries
          its own. */}
      <section className="relative z-10 border-t border-gray-800">
        <div className="mx-auto max-w-3xl px-6 pt-16 text-center md:pt-20">
          <div className="mb-3 text-sm font-bold uppercase tracking-wider text-green-500">See it with real numbers</div>
          <p className="text-lg leading-relaxed text-gray-300">
            {`Here is one example household: paid ${formatUsd(SAMPLE_PAYCHECK)} every other Friday, with rent, electric, car insurance, a phone bill, two credit cards and a car loan. Every figure below comes from the same calculations the app runs on your own numbers.`}
          </p>
        </div>
      </section>

      <PaycheckAllocation
        eyebrow="Where each paycheck goes"
        heading="Every dollar has a job before payday."
        desc={`Bills, debt payments and savings come out of the ${sample.nextPaydayLabel} paycheck first. What is left is Safe to Spend.`}
        sample={sample}
      />

      <SafeToSpendShowcase
        eyebrow="Safe to Spend + Paycheck Shield"
        heading="Know what's safe today. See trouble before it hits."
        desc="Safe to Spend walks through every bill and payment until the next paycheck and finds the lowest point. Paycheck Shield then tests the plan against surprises like a car repair or a missed paycheck. Both are on the Free plan."
        sample={sample}
      />

      <DebtPayoffMoment
        eyebrow="Your debt-free date"
        heading="Pay debt strategically."
        desc="The app works out how much each paycheck can safely put toward debt, aims it at the most expensive debt first, and shows the date you will be debt-free. Snowball and avalanche plans are on Accelerate."
        sample={sample}
      />

      {/* During the pay period */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-20 md:py-24">
        <SectionHeading
          eyebrow="Between paydays"
          title="It keeps watching so you don't have to"
          desc="Turn on the reminders you want in Notification Settings. Every number in them is projected from what you entered."
        />
        <div className="grid gap-5 sm:grid-cols-2">
          {REMINDERS.map((r) => (
            <div key={r.title} className="flex gap-4 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-green-500/20 bg-green-500/10">
                <r.icon className="text-green-400" size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 className="mb-1.5 text-lg font-bold">{r.title}</h3>
                <p className="leading-relaxed text-gray-400">{r.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* What the app needs */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-20 md:pb-24">
        <SectionHeading eyebrow="Your data" title="You decide what the app sees" />
        <div className="grid gap-8 md:grid-cols-3">
          {TRUST.map((t) => (
            <div key={t.title} className="text-center md:text-left">
              <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-green-500/20 bg-green-500/10 md:mx-0">
                <t.icon className="text-green-400" size={20} aria-hidden="true" />
              </span>
              <h3 className="mb-2 text-lg font-bold">{t.title}</h3>
              <p className="leading-relaxed text-gray-400">{t.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final call to action */}
      <section
        className="relative z-10 border-t border-gray-800 py-20 md:py-24"
        style={{ background: "linear-gradient(180deg, transparent, rgba(34,197,94,0.08))" }}
      >
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="mb-5 text-[32px] font-extrabold leading-[1.05] md:text-[44px]">Start planning your next paycheck.</h2>
          <p className="mb-9 text-lg text-gray-400">Set up takes a few minutes. Start free and upgrade anytime.</p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              onClick={() => trackCta("how_it_works_bottom")}
              className="inline-flex w-full items-center justify-center rounded-xl bg-green-500 px-8 py-4 text-base font-bold text-black transition hover:bg-green-600 sm:w-auto"
            >
              Start free
            </Link>
            <Link
              href="/pricing"
              className="inline-flex w-full items-center justify-center rounded-xl border border-gray-700 px-8 py-4 text-base font-semibold text-white transition hover:border-gray-500 sm:w-auto"
            >
              Compare plans
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
