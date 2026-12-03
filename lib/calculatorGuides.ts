// lib/calculatorGuides.ts
//
// Dec 1 2026. Search Console listed the calculator pages as "Crawled -
// currently not indexed": each page was one sentence of text plus an
// interactive widget, so to a crawler they were nearly empty and nearly
// identical. This adds a server-rendered guide under each calculator --
// what the math does (matching the component's real formula), a worked
// example with real numbers, practical tips and an FAQ (also emitted as
// FAQPage structured data). Rendered by app/calculators/[slug]/page.tsx.
//
// Keep each "howItWorks" in step with the matching component in
// app/components/calculators/ -- if a formula changes there, change it here.

export type CalculatorGuide = {
  howItWorks: string[]
  example: { title: string; lines: string[]; result: string }
  tips: string[]
  faqs: { q: string; a: string }[]
}

export const CALCULATOR_GUIDES: Record<string, CalculatorGuide> = {
  // Dec 2 2026. The example below is pinned by
  // lib/__tests__/publicSafeToSpend.test.ts (Test 1) -- change both together.
  "safe-to-spend": {
    howItWorks: [
      "Your bank balance is not what you can spend. Some of it is already promised to bills that come out before your next paycheck arrives. This calculator puts your balance, your paychecks and your bills on one calendar for the next two months and walks it day by day.",
      "Every paycheck is added on the day it lands and every bill is subtracted on the day it's due. Safe to spend is the lowest your balance gets along the way. Spend more than that today and some bill on that tightest day won't clear. Spend that much or less and every bill still gets paid on time.",
      "Your balance is taken as of today, so a bill due today or earlier is treated as already paid and is not subtracted again. When a bill and a paycheck land on the same day, the bill is counted first, because you can't count on the deposit posting before the payment. This is the same calculation the Paycheck Planner app runs for your real accounts.",
    ],
    example: {
      title: "Example: $1,200 in checking on the 2nd of the month",
      lines: [
        "Paid $1,650 every two weeks, next paycheck on the 4th",
        "Rent of $1,100 already came out on the 1st",
        "Phone $80 on the 3rd, car payment $350 on the 10th, electric $120 on the 15th",
        "On the 3rd the phone bill takes the balance to $1,120 -- the lowest it gets before the paycheck lands",
      ],
      result: "Safe to spend: $1,120. Anything more and the phone bill on the 3rd would bounce.",
    },
    tips: [
      "Use the balance your bank shows as available right now, not the one from your last statement.",
      "Add minimum payments on cards and loans as bills -- they come out of checking just like rent.",
      "If the answer is negative, that's the gap to close before the tightest day, not the whole month. Moving one due date or one payment can fix it.",
      "Check again after every payday. The number changes as paychecks land and bills clear.",
    ],
    faqs: [
      {
        q: "Why isn't safe to spend just my balance minus my bills?",
        a: "Because paychecks land in between. Subtracting a whole month of bills from today's balance ignores the paycheck coming Friday and makes the number look worse than it is. Looking at the lowest point on the calendar counts both.",
      },
      {
        q: "What does my tightest day mean?",
        a: "It's the day your balance is projected to be at its lowest -- usually just before a paycheck, right after a big bill. Whatever you spend today has to still be covered on that day.",
      },
      {
        q: "Does this include savings?",
        a: "No. It only looks at your checking balance, your paychecks and the bills paid from checking. Money you keep in savings stays out of it.",
      },
      {
        q: "Is my information saved?",
        a: "No. Everything stays in your browser and nothing is sent anywhere. Create a free Paycheck Planner account if you want it saved and kept up to date.",
      },
    ],
  },

  paycheck: {
    howItWorks: [
      "Enter the gross pay for one paycheck and how often you're paid. The calculator first takes out your pre-tax deductions (401(k), HSA and similar) as a percentage of gross, because those come out before income tax is figured.",
      "It then applies one combined tax rate to what's left. That rate is meant to cover everything withheld as tax -- federal income tax, state income tax and the 7.65% for Social Security and Medicare -- so for most people it lands somewhere between 15% and 30%. Last, it subtracts flat per-paycheck deductions like health insurance, and multiplies the result by your number of paychecks to show yearly take-home pay.",
      "This is a quick estimate, not a withholding table. It doesn't model brackets or filing status; for a bracket-based estimate at a specific salary, see the budget-by-salary pages.",
    ],
    example: {
      title: "Example: $2,000 every two weeks",
      lines: [
        "Gross pay: $2,000 per paycheck, paid biweekly (26 paychecks a year)",
        "Pre-tax 401(k) at 5%: $100, leaving $1,900",
        "Combined tax rate of 22% on $1,900: $418",
        "Health insurance: $75 per paycheck",
      ],
      result: "Take-home is $1,407 per paycheck, or about $36,582 a year.",
    },
    tips: [
      "Use your most recent pay stub to set the tax rate: divide total taxes withheld by gross pay (after pre-tax deductions) for that period.",
      "Check the result against your actual bank deposit. If they differ by more than a few dollars, a deduction is missing.",
      "Budget from this take-home number, never from gross pay.",
    ],
    faqs: [
      {
        q: "What tax rate should I enter?",
        a: "Use the share of each paycheck that goes to all taxes combined. Your pay stub shows it: add federal, state, Social Security and Medicare withholding, then divide by gross pay after pre-tax deductions. Many people land between 15% and 30%.",
      },
      {
        q: "Why does a 401(k) contribution lower my taxes?",
        a: "A traditional 401(k) contribution comes out before federal income tax is figured, so you're taxed on less. Your take-home drops by less than the amount you contribute.",
      },
      {
        q: "Is this the same as my W-4 withholding?",
        a: "No. Your employer's payroll system uses IRS withholding tables and your W-4. This calculator uses one blended rate you choose, which makes it fast for planning but less exact than your actual stub.",
      },
    ],
  },

  "50-30-20-budget": {
    howItWorks: [
      "Enter your monthly take-home pay -- what actually lands in your account after taxes and deductions. The calculator splits it three ways: 50% for needs, 30% for wants and 20% for savings and extra debt payments.",
      "Needs are what keep you housed, fed, insured, employed and current on minimum payments: rent or mortgage, utilities, groceries, transportation to work, insurance and minimum debt payments. Wants are everything that improves life without being required. The 20% covers your emergency fund, retirement and any payment above a debt's minimum.",
    ],
    example: {
      title: "Example: $4,000 a month take-home",
      lines: ["Needs at 50%: $2,000", "Wants at 30%: $1,200", "Savings and extra debt at 20%: $800"],
      result: "If rent alone is $1,600, needs will run over 50% -- a sign to trim wants or plan housing costs, not a sign the method failed.",
    },
    tips: [
      "Treat the percentages as a starting point. In high-rent areas, needs often run 55% to 60%; take the difference from wants first.",
      "Minimum payments are needs. Anything extra toward debt belongs in the 20%.",
      "Split the monthly numbers across your paychecks so each payday has its own targets.",
    ],
    faqs: [
      {
        q: "Should the 50/30/20 rule use gross or net pay?",
        a: "Net, or take-home, pay. Budgeting from gross pay counts money you never receive, which is the most common reason a budget doesn't match the bank account.",
      },
      {
        q: "What if my needs are more than 50%?",
        a: "That's common, especially with high rent. Take the difference from wants before cutting savings, and treat the 20% savings share as the part to protect.",
      },
      {
        q: "Does paying extra on a credit card count as savings?",
        a: "Yes. In 50/30/20, anything paid above a debt's minimum goes in the 20% savings-and-debt share, because it improves your finances the same way saving does.",
      },
    ],
  },

  "biweekly-budget": {
    howItWorks: [
      "Enter one paycheck's take-home pay, your total monthly bills and the date of your first paycheck of the year. The calculator multiplies monthly bills by 12 and divides by 26 to find how much of every paycheck to set aside so bills are always covered.",
      "Because 26 paychecks don't divide evenly into 12 months, most months get two paychecks and two months get three. The calculator walks through the year from your first payday and lists the three-paycheck months, so you can plan for them instead of being surprised.",
    ],
    example: {
      title: "Example: $1,800 paychecks, $2,600 a month in bills",
      lines: [
        "Yearly bills: $2,600 x 12 = $31,200",
        "Set aside per paycheck: $31,200 / 26 = $1,200",
        "Left from each paycheck: $1,800 - $1,200 = $600",
        "First payday Friday, January 8, 2027: April and October each have three paydays",
      ],
      result: "Setting aside $1,200 every payday covers every bill all year, and the two extra paychecks are free for savings or debt.",
    },
    tips: [
      "Budget each month as if it has two paychecks; treat the third as a bonus with a job assigned in advance.",
      "Move the set-aside amount to a separate bills account on payday so it isn't spent by accident.",
      "If your first paycheck lands on January 1, you'll get 27 paychecks that year -- check the list for a third three-paycheck month.",
    ],
    faqs: [
      {
        q: "How many paychecks do you get a year if paid biweekly?",
        a: "Usually 26. When the first payday falls on January 1, or January 2 in a leap year, there are 27 that year.",
      },
      {
        q: "Which months have three paychecks?",
        a: "It depends on your first payday. Enter it in the calculator to see your exact months; for a first payday of Friday, January 8, 2027, they're April and October.",
      },
      {
        q: "Should I budget with the third paycheck?",
        a: "No. Build the monthly budget on two paychecks so every month works, then use the third paycheck for savings, debt or planned irregular costs.",
      },
    ],
  },

  "debt-payoff": {
    howItWorks: [
      "Enter the balance, the interest rate (APR) and the monthly payment. The calculator works month by month: it adds one month of interest (APR / 12 times the remaining balance), subtracts your payment, and repeats until the balance reaches zero.",
      "It reports how many months that takes, the total interest and the total paid. If the payment is less than the first month's interest, the balance would never go down, and the calculator tells you so instead of showing a date.",
    ],
    example: {
      title: "Example: $6,000 at 24% APR",
      lines: [
        "First month's interest: $6,000 x 24% / 12 = $120",
        "At $150 a month: 82 months, about $6,191 in interest",
        "At $250 a month: 34 months, about $2,256 in interest",
        "At $350 a month: 22 months, about $1,421 in interest",
      ],
      result: "Going from $150 to $250 a month saves almost $3,936 in interest and finishes four years sooner.",
    },
    tips: [
      "Try your current payment, then add $50 and $100 to see how much each extra dollar saves.",
      "With several debts, put extra money toward one at a time -- highest rate first saves the most interest.",
      "A lower rate from consolidation helps only if the payment stays the same or goes up.",
    ],
    faqs: [
      {
        q: "Why does my payoff time drop so much when I pay a little more?",
        a: "At first most of a small payment goes to interest. Every extra dollar goes straight to principal, which lowers next month's interest too, so the effect builds over time.",
      },
      {
        q: "What if the calculator says the balance never goes down?",
        a: "Your payment is smaller than the interest added each month. You'll need a bigger payment, a lower rate, or both before the balance can shrink.",
      },
      {
        q: "Does this match how my credit card charges interest?",
        a: "It's close. Most cards charge interest daily on the average daily balance, which can differ slightly from a monthly calculation, and new purchases or fees change the result.",
      },
    ],
  },

  "savings-goal": {
    howItWorks: [
      "There are two ways to use it. Pick a target date and the calculator divides what you still need (goal minus what you've saved) by the months until that date to find the monthly amount. Or enter a monthly amount and it divides what you still need by that amount, rounding up, to find how many months it will take.",
      "It doesn't add interest. That keeps the plan conservative: any interest your savings earn gets you there a little sooner.",
    ],
    example: {
      title: "Example: $3,000 for a car down payment",
      lines: [
        "Already saved: $600, so $2,400 to go",
        "Target date 10 months away: $2,400 / 10 = $240 a month",
        "Or save $200 a month: $2,400 / $200 = 12 months",
      ],
      result: "If you're paid biweekly, $240 a month is about $111 per paycheck ($240 x 12 / 26).",
    },
    tips: [
      "Give the goal a purpose and a date -- both make it easier to keep the transfer going.",
      "Automate the transfer for payday, before the money is spent.",
      "Keep each goal in its own account or labeled sub-account so it isn't mixed with your emergency fund.",
    ],
    faqs: [
      {
        q: "How much should I save each month to reach my goal?",
        a: "Subtract what you've saved from the goal, then divide by the months until your target date. The calculator does this for you.",
      },
      {
        q: "What if the monthly amount doesn't fit my budget?",
        a: "Move the date out or lower the goal. A smaller transfer you keep making beats a bigger one you stop after two months.",
      },
      {
        q: "Does it include interest?",
        a: "No. Leaving interest out keeps the plan conservative, so you'll usually finish a little early.",
      },
    ],
  },

  "monthly-budget": {
    howItWorks: [
      "Enter your monthly take-home pay and list your expenses. The calculator adds the expenses and subtracts the total from your income, so you can see right away whether the month is in the black or the red.",
      "It starts with the five most common categories -- housing, utilities, groceries, transportation and debt payments -- and you can rename them, add more or remove any you don't need.",
    ],
    example: {
      title: "Example: $3,800 a month take-home",
      lines: [
        "Rent: $1,300",
        "Utilities: $220",
        "Groceries: $500",
        "Transportation: $350",
        "Debt payments: $400",
      ],
      result: "Expenses total $2,770, leaving $1,030 for everything else, including savings.",
    },
    tips: [
      "Use real numbers from your last two or three bank statements, not guesses.",
      "Add yearly costs like insurance or registration as a monthly amount (the yearly cost / 12).",
      "Give the leftover a job -- savings, extra debt payments or a planned fun budget -- so it doesn't disappear.",
    ],
    faqs: [
      {
        q: "What should a monthly budget include?",
        a: "Every regular cost: housing, utilities, groceries, transportation, insurance, debt payments, subscriptions and a realistic amount for personal spending. Add irregular yearly costs as a monthly share.",
      },
      {
        q: "What if my expenses are more than my income?",
        a: "Start with wants -- dining out, subscriptions, shopping -- before needs. If needs alone are more than income, the fix is usually housing, transportation or debt terms.",
      },
      {
        q: "Should I budget monthly or by paycheck?",
        a: "Both help. A monthly budget shows the big picture; budgeting by paycheck makes sure each payday covers the bills due before the next one.",
      },
    ],
  },

  "emergency-fund": {
    howItWorks: [
      "Enter your essential monthly expenses and choose how many months to cover. The calculator multiplies them to set your target, subtracts what you've already saved, and divides the rest by your monthly savings amount (rounded up) to show how many months it will take.",
      "Essential means what you'd still have to pay if your income stopped: housing, utilities, groceries, insurance, transportation and minimum debt payments -- not your full lifestyle spending.",
    ],
    example: {
      title: "Example: $2,400 a month in essentials",
      lines: [
        "Three-month target: $2,400 x 3 = $7,200",
        "Already saved: $1,500, so $5,700 to go",
        "Saving $300 a month: $5,700 / $300 = 19 months",
      ],
      result: "Raising the transfer to $400 a month gets there in 15 months instead.",
    },
    tips: [
      "Build in stages: $500 to $1,000 first, then one month of essentials, then three to six.",
      "Keep it in a separate savings account -- ideally at a different bank from checking.",
      "Aim for six months if your income varies or you're the only earner in your household.",
    ],
    faqs: [
      {
        q: "How big should my emergency fund be?",
        a: "Three to six months of essential expenses is the usual long-term target. Start with $500 to $1,000, which covers most single surprise costs, and grow it from there.",
      },
      {
        q: "Should I build an emergency fund or pay off debt first?",
        a: "A common order is a starter fund of $500 to $1,000, then high-interest debt, then the full three to six months.",
      },
      {
        q: "Where should I keep it?",
        a: "In a separate, easy-to-reach savings account, such as a high-yield savings account. It should be available within a day or two, not invested.",
      },
    ],
  },
}

export function getCalculatorGuide(slug: string): CalculatorGuide | undefined {
  return CALCULATOR_GUIDES[slug]
}
