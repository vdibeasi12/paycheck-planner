// lib/featureGuide.ts
//
// Nov 30 2026. THE feature guide: every feature, the plan that includes it,
// and what it does. Moved here from app/features/page.tsx so the Features
// page and the pricing page's comparison table read the same list -- they
// can no longer describe features or plan access differently (Vince: "follow
// the feature guide").
//
// Plan labels must match the real gates in lib/permissions.ts (and the
// database trigger for debt limits). If a gate moves there, change the
// matching `plan` here and both pages follow.

export type GuidePlan = "Free" | "Momentum" | "Accelerate" | "Autopilot"

export type Feature = {
  name: string
  plan: GuidePlan
  body: string
  href?: string
  // For a feature whose plans differ by an amount rather than yes/no (debt
  // tracking), what the pricing table shows in each plan's column.
  limits?: { free: string; starter: string; premium: string; connected: string }
}

export type Section = {
  id: string
  title: string
  intro: string
  features: Feature[]
}

export const FEATURE_GUIDE: Section[] = [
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
        name: "Your balances",
        plan: "Free",
        body:
          "Enter your checking and savings balances yourself. Checking moves forward on its own as paychecks arrive and bills are paid, so Safe to Spend starts from real money. Savings is never counted as spendable.",
        href: "/safe-to-spend#balances",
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
        limits: { free: "Up to 3", starter: "Up to 10", premium: "Unlimited", connected: "Unlimited" },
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
      {
        name: "Net worth and assets",
        plan: "Free",
        body: "Add what you own next to what you owe and watch your net worth change as debts come down.",
        href: "/dashboard",
      },
      {
        name: "Debt analytics",
        plan: "Accelerate",
        body:
          "See which debt is costing you the most, what paying only the minimum would cost, and how far you have come since you started.",
        href: "/debt#analytics",
      },
    ],
  },
  {
    id: "autopilot",
    title: "Keep your numbers current",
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
