// lib/pseoFeatured.ts
//
// Dec 7 2026. Search Console dropped every programmatic salary and debt page
// ("Crawled - currently not indexed"): measured with 5-word shingles after
// stripping the numbers, the 13 salary pages were 98-100% the same text and
// the 10 debt pages 90%. Changing only the numbers does not make a page
// different in Google's eyes, and a large block of near-duplicate pages can
// weigh on how the whole site is judged.
//
// Vince chose: keep six pages and make them genuinely different, and keep the
// other 17 live for visitors but out of Google's index (noindex, follow) and
// out of the sitemap. The six were picked for the people Paycheck Planner is
// for -- $40k, $50k and $60k salaries, and $5k, $10k and $20k of debt.
//
// What makes these six different is the WRITING: each page gets its own
// sections on the problem that actually defines that amount, plus its own
// FAQs. Every figure inside the prose still comes from the page's computed
// data (lib/pseoPages.ts), never typed in by hand, so nothing goes stale
// when the tax year switches on Jan 1.

import { money, salarySlug, debtSlug, type SalaryPageData, type DebtPageData } from "./pseoPages"

export const FEATURED_SALARY_AMOUNTS = [40_000, 50_000, 60_000]
export const FEATURED_DEBT_AMOUNTS = [5_000, 10_000, 20_000]

export function isFeaturedSalary(amount: number): boolean {
  return FEATURED_SALARY_AMOUNTS.includes(amount)
}
export function isFeaturedDebt(amount: number): boolean {
  return FEATURED_DEBT_AMOUNTS.includes(amount)
}
export const FEATURED_PSEO_SLUGS = [...FEATURED_SALARY_AMOUNTS.map(salarySlug), ...FEATURED_DEBT_AMOUNTS.map(debtSlug)]

export type FeaturedSection = { heading: string; paragraphs: string[] }
export type FeaturedContent = { sections: FeaturedSection[]; faqs: Array<{ q: string; a: string }> }

const cents = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct = (rate: number) => `${Math.round(rate * 1000) / 10}%`

function years(months: number): string {
  const y = Math.floor(months / 12)
  const m = months % 12
  if (y === 0) return `${m} month${m === 1 ? "" : "s"}`
  if (m === 0) return `${y} year${y === 1 ? "" : "s"}`
  return `${y} year${y === 1 ? "" : "s"} and ${m} month${m === 1 ? "" : "s"}`
}

// ---------------------------------------------------------------------------
// Salaries
// ---------------------------------------------------------------------------

function salary40k(d: SalaryPageData): FeaturedContent {
  const { breakdown: b, split, rent, hourly, paychecks, keepPerThousand, emergencyFund } = d
  const leftAfterThirtyPctRent = Math.round(split.needs - rent.thirtyPercent)
  const starter = 1000
  const monthsToStarter = split.savingsAndDebt > 0 ? Math.ceil(starter / split.savingsAndDebt) : 0
  const overtimeHour = Math.round(hourly.gross * 1.5 * 100) / 100
  return {
    sections: [
      {
        heading: "On $40,000, rent decides everything else",
        paragraphs: [
          `The common rule says to keep rent at 30% of gross pay. On ${money(d.amount)} that is ${money(rent.thirtyPercent)} a month -- but that is ${rent.thirtyPercentShareOfTakeHome}% of the ${money(b.netMonthly)} you actually take home, and it uses up most of the ${money(split.needs)} a 50/30/20 budget sets aside for all needs. After ${money(rent.thirtyPercent)} of rent, only ${money(leftAfterThirtyPctRent)} is left in that budget for utilities, groceries, insurance, gas and minimum payments.`,
          `That is why the rent number matters more at this salary than any other line in the budget. Many landlords also want your yearly pay to be at least 40 times the monthly rent, which caps you at ${money(rent.landlordMax)} on paper. Aiming closer to ${money(rent.comfortable)} (25% of gross) -- a roommate, a smaller place, or a longer commute -- is what turns a budget that breaks every month into one with room to save.`,
        ],
      },
      {
        heading: "Paid by the hour? Here's what extra hours are worth",
        paragraphs: [
          `${money(d.amount)} a year is ${cents(hourly.gross)} an hour for a 40-hour week, or about ${cents(hourly.net)} an hour after federal tax, Social Security and Medicare. An hour of overtime at time-and-a-half is ${cents(overtimeHour)} before tax.`,
          `At this income your extra dollars are taxed in the ${pct(d.bracket.rate)} federal bracket plus Social Security and Medicare, so you keep about ${money(keepPerThousand)} of every extra $1,000 you earn. Overtime and a second job are not eaten up by taxes the way people often fear -- they are one of the fastest ways to build a cushion at this salary.`,
        ],
      },
      {
        heading: "Your first goal: one bad week shouldn't become debt",
        paragraphs: [
          `A full three-month emergency fund at this income is ${money(emergencyFund.threeMonths)}. That is a real target, but it is not the first one. Start with ${money(starter)}: at the ${money(split.savingsAndDebt)} a month the 50/30/20 split sets aside, that takes about ${monthsToStarter} month${monthsToStarter === 1 ? "" : "s"}, and it covers the car repair or short paycheck that would otherwise land on a credit card.`,
          `If you're paid every two weeks, each paycheck is about ${money(paychecks.biweekly)}, and two months a year you get a third one. Budgeting on two paychecks a month and sending each third paycheck straight to savings is the simplest way to build that cushion without feeling it.`,
        ],
      },
    ],
    faqs: [
      {
        q: `Can you live on ${money(d.amount)} a year by yourself?`,
        a: `Yes, but rent is the deciding number. Take-home pay is about ${money(b.netMonthly)} a month, so rent near ${money(rent.comfortable)} leaves a workable budget, while rent at the full ${money(rent.thirtyPercent)} (30% of gross) leaves only ${money(leftAfterThirtyPctRent)} of the needs budget for every other essential.`,
      },
      {
        q: `How much is ${money(d.amount)} a year per hour?`,
        a: `About ${cents(hourly.gross)} an hour before tax for a full-time, 40-hour week, or about ${cents(hourly.net)} an hour after federal tax, Social Security and Medicare.`,
      },
    ],
  }
}

function salary50k(d: SalaryPageData): FeaturedContent {
  const { breakdown: b, split, rent, retirement, keepPerThousand, roomToNextBracket, payoffExample } = d
  const leftAfterThirtyPctRent = Math.round(split.needs - rent.thirtyPercent)
  const leftAfterComfortableRent = Math.round(split.needs - rent.comfortable)
  return {
    sections: [
      {
        heading: "Rent and a car payment can't both be big on $50,000",
        paragraphs: [
          `A 50/30/20 budget on ${money(b.netMonthly)} of take-home sets aside ${money(split.needs)} a month for needs. Rent at the full 30%-of-gross level, ${money(rent.thirtyPercent)}, leaves ${money(leftAfterThirtyPctRent)} of that for everything else essential -- utilities, groceries, insurance, gas and any car payment.`,
          `That is the trade-off that defines this salary: you can have the larger apartment or a car payment, but usually not both without dipping into the money meant for savings. With rent nearer ${money(rent.comfortable)}, ${money(leftAfterComfortableRent)} of the needs budget is left for everything else -- enough room for a modest car payment and insurance on top of the basics.`,
        ],
      },
      {
        heading: "A raise at $50,000 is almost all yours",
        paragraphs: [
          roomToNextBracket !== null
            ? `Your salary could rise another ${money(roomToNextBracket)} before any of it reaches the next federal bracket. Until then, every extra $1,000 adds about ${money(keepPerThousand)} to take-home pay after federal tax, Social Security and Medicare.`
            : `Every extra $1,000 adds about ${money(keepPerThousand)} to take-home pay after federal tax, Social Security and Medicare.`,
          `Even past that point, only the dollars above the line are taxed at the higher rate. A raise never lowers your take-home pay -- the "moving into a higher bracket" worry is about the extra dollars only.`,
        ],
      },
      {
        heading: "Starting a 401(k) costs less than it looks",
        paragraphs: [
          `Putting ${retirement.percent}% of pay into a traditional 401(k) at ${money(d.amount)} is about ${money(retirement.monthlyContribution)} a month, but your take-home only drops by about ${money(retirement.monthlyTakeHomeDrop)}, because that money comes out before federal income tax and saves about ${money(retirement.monthlyTaxSaved)} a month in tax. If your employer matches, the match is added on top.`,
          payoffExample.nonAmortizing
            ? `If you carry a high-rate credit card balance, it can make sense to contribute just enough to get the full match, then send the rest of your savings share at the card first.`
            : `If you also carry credit card debt, the two can work together: at ${money(payoffExample.extraPayment)} a month -- this salary's 20% savings-and-debt share -- a ${money(payoffExample.startingBalance)} card at ${payoffExample.apr}% APR is paid off in about ${payoffExample.months} months. Many people contribute enough to get the full match, clear the card, then raise the 401(k) percentage.`,
        ],
      },
    ],
    faqs: [
      {
        q: `Is ${money(d.amount)} a year a good salary?`,
        a: `It depends heavily on where you live, mostly because of rent. It comes to about ${money(b.netMonthly)} a month after federal taxes. With rent near ${money(rent.comfortable)}, a 50/30/20 budget leaves room for a car payment and ${money(split.savingsAndDebt)} a month of savings; with rent at ${money(rent.thirtyPercent)} or more, the budget gets tight quickly.`,
      },
      {
        q: `How much does a 401(k) contribution cut a ${money(d.amount)} paycheck?`,
        a: `A ${retirement.percent}% contribution is about ${money(retirement.monthlyContribution)} a month, but take-home pay only drops about ${money(retirement.monthlyTakeHomeDrop)} because the contribution lowers your federal income tax by about ${money(retirement.monthlyTaxSaved)} a month.`,
      },
    ],
  }
}

function salary60k(d: SalaryPageData): FeaturedContent {
  const { breakdown: b, split, keepPerThousand, roomToNextBracket, emergencyFund, payoffExample, paychecks } = d
  const lowerBracketPlusFica = keepPerThousand
  return {
    sections: [
      {
        heading: "Close to the next tax bracket -- and why that's fine",
        paragraphs: [
          roomToNextBracket !== null
            ? `At ${money(d.amount)}, your salary is only ${money(roomToNextBracket)} below the point where the next federal bracket starts. People in this spot sometimes worry that a raise will push them into a higher bracket and cost them money. It can't. Only the dollars above the line are taxed at the higher rate.`
            : `Only the dollars above each bracket line are taxed at the higher rate, so a raise never lowers your take-home pay.`,
          `Right now you keep about ${money(lowerBracketPlusFica)} of each extra $1,000 after federal tax, Social Security and Medicare. Past the line you'd keep a little less of each new dollar -- but every dollar of a raise still adds to your take-home.`,
        ],
      },
      {
        heading: "$60,000 is where real progress gets fast",
        paragraphs: [
          `A 50/30/20 budget on ${money(b.netMonthly)} a month of take-home sets aside ${money(split.savingsAndDebt)} a month for savings and extra debt payments. That is enough to move quickly: ${
            payoffExample.nonAmortizing
              ? `it can make a serious dent in a credit card balance within a year.`
              : `a ${money(payoffExample.startingBalance)} credit card at ${payoffExample.apr}% APR is gone in about ${payoffExample.months} months, with about ${money(payoffExample.totalInterest)} of interest along the way.`
          }`,
          `The risk at this income isn't that the money runs out -- it's that it disappears into small upgrades. Deciding where the ${money(split.savingsAndDebt)} goes on payday, before it can be spent, is what separates a $60,000 budget that builds wealth from one that just feels comfortable.`,
        ],
      },
      {
        heading: "Building a full emergency fund",
        paragraphs: [
          `Three months of needs at this salary is ${money(emergencyFund.threeMonths)}, and six months is ${money(emergencyFund.sixMonths)}. Saving the full 20% share, three months takes about ${emergencyFund.monthsToThree} months.`,
          `If you're paid every two weeks (about ${money(paychecks.biweekly)} a paycheck), the two "extra" third paychecks each year add up to about ${money(paychecks.biweekly * 2)} -- a large head start on that goal without touching your monthly budget.`,
          `Keep the fund in a separate savings account from your checking, so it doesn't quietly become spending money. Out of sight is the point: the money is there for a job loss or a big repair, not for a good sale.`,
        ],
      },
    ],
    faqs: [
      {
        q: `Will a raise from ${money(d.amount)} push me into a higher tax bracket?`,
        a:
          roomToNextBracket !== null
            ? `Only if it's more than about ${money(roomToNextBracket)}, and even then only the dollars above the bracket line are taxed at the higher rate. A raise never reduces your take-home pay.`
            : `Only the dollars above the bracket line are taxed at the higher rate, so a raise never reduces your take-home pay.`,
      },
      {
        q: `How fast can I build an emergency fund on ${money(d.amount)}?`,
        a: `Saving the 50/30/20 share of about ${money(split.savingsAndDebt)} a month, a three-month fund of ${money(emergencyFund.threeMonths)} takes about ${emergencyFund.monthsToThree} months.`,
      },
    ],
  }
}

export function featuredSalaryContent(d: SalaryPageData): FeaturedContent | null {
  if (d.amount === 40_000) return salary40k(d)
  if (d.amount === 50_000) return salary50k(d)
  if (d.amount === 60_000) return salary60k(d)
  return null
}

// ---------------------------------------------------------------------------
// Debt
// ---------------------------------------------------------------------------

function debt5k(d: DebtPageData): FeaturedContent {
  const min = d.scenarios[0]
  const next = d.scenarios[1]
  const t24 = d.targets.find((t) => t.months === 24)!
  const extra = next ? Math.round(next.monthlyPayment - min.monthlyPayment) : 0
  const saved = next ? Math.round(min.totalInterest - next.totalInterest) : 0
  return {
    sections: [
      {
        heading: "The minimum payment trap at $5,000",
        paragraphs: [
          `At ${d.apr}% APR, ${money(d.amount)} grows by about ${cents(d.dailyInterestAtStart)} a day. A minimum-style payment of ${money(min.monthlyPayment)} a month covers that interest with very little left over, so the balance barely moves: it takes about ${years(min.months)} to pay off and costs about ${money(min.totalInterest)} in interest${min.totalInterest > d.amount ? " -- more than the debt itself" : ""}.`,
          next
            ? `The fix is smaller than it sounds. Paying ${money(next.monthlyPayment)} instead -- just ${money(extra)} more a month -- finishes in about ${years(next.months)} and saves about ${money(saved)} in interest.`
            : `Paying even a little more than the minimum each month changes the picture quickly.`,
        ],
      },
      {
        heading: "A two-year plan you can actually keep",
        paragraphs: [
          `To be done in two years, the payment is about ${cents(t24.payment)} a month, with about ${money(t24.totalInterest)} of interest in total. That is a realistic target on most budgets, and having an end date makes it much easier to stick with than "as much as I can."`,
          `Set the payment to come out automatically the day after payday, and it happens before the money can go anywhere else.`,
        ],
      },
      {
        heading: "When a balance transfer is worth it",
        paragraphs: [
          `On a balance this size, the rate makes a real difference. The same three-year plan costs about ${money(d.rateComparison.find((r) => r.apr === d.apr)!.totalInterest)} in interest at ${d.apr}%, but about ${money(d.rateComparison.find((r) => r.apr === 12)!.totalInterest)} at 12%. A 0% balance transfer card can do even better -- as long as you check the transfer fee (often 3% to 5%) and have a plan to clear the balance before the promotional rate ends.`,
          `Whichever route you take, stop adding to the balance while you pay it down. New purchases on the same card push the payoff date back every month and make the plan impossible to finish on schedule.`,
        ],
      },
    ],
    faqs: [
      {
        q: `How long does it take to pay off ${money(d.amount)} making minimum payments?`,
        a: `With a minimum-style payment of ${money(min.monthlyPayment)} a month at ${d.apr}% APR, about ${years(min.months)}, and about ${money(min.totalInterest)} in interest. Paying ${next ? money(next.monthlyPayment) : "more"} a month cuts that sharply.`,
      },
      {
        q: `How much should I pay a month to clear ${money(d.amount)} in two years?`,
        a: `About ${cents(t24.payment)} a month at ${d.apr}% APR, with about ${money(t24.totalInterest)} in total interest.`,
      },
    ],
  }
}

function debt10k(d: DebtPageData): FeaturedContent {
  const t24 = d.targets.find((t) => t.months === 24)!
  const t36 = d.targets.find((t) => t.months === 36)!
  const t60 = d.targets.find((t) => t.months === 60)!
  return {
    sections: [
      {
        heading: "$10,000 is usually more than one balance",
        paragraphs: [
          `Ten thousand dollars of debt is often spread across two or three cards. That matters, because it gives you a choice of order. Paying the highest-rate balance first (the avalanche method) saves the most interest; paying the smallest balance first (the snowball method) gets a card to zero sooner, which keeps many people going. Either works far better than splitting extra money evenly.`,
          `Whatever the order, every card still gets its minimum each month. Only the extra goes to the one you're targeting, and when it's paid off, its payment rolls onto the next.`,
        ],
      },
      {
        heading: "Why the shortest plan costs less overall",
        paragraphs: [
          `Stretching the payoff out makes the monthly payment smaller, but you pay for that time. Over five years the payment is about ${cents(t60.payment)} a month with about ${money(t60.totalInterest)} of interest. Over three years it's about ${cents(t36.payment)} a month and ${money(t36.totalInterest)}. Over two years, about ${cents(t24.payment)} a month and ${money(t24.totalInterest)}.`,
          `Going from five years to two saves about ${money(t60.totalInterest - t24.totalInterest)} -- which is why it's worth picking the shortest plan your budget can actually handle, then sticking to it.`,
        ],
      },
      {
        heading: "Can your income handle a three-year plan?",
        paragraphs: [
          d.salaryFor36
            ? `The three-year payment of about ${cents(t36.payment)} a month fits inside the 50/30/20 savings-and-debt share starting at about a ${money(d.salaryFor36.amount)} salary, where that share is roughly ${money(d.salaryFor36.savingsShare)} a month. Below that, a three-year plan means trimming wants for a while, or choosing a longer plan.`
            : `A three-year plan costs about ${cents(t36.payment)} a month. Compare that with what your budget can set aside each month for savings and debt.`,
          `If the three-year payment doesn't fit yet, start with the five-year payment of about ${cents(t60.payment)} and send every raise, tax refund and third paycheck straight at the balance. Each extra payment shortens the plan, and once you're in the habit, moving up to the faster payment is much easier.`,
        ],
      },
    ],
    faqs: [
      {
        q: `Should I pay off ${money(d.amount)} one card at a time or all at once?`,
        a: `One at a time. Pay every minimum, then put all the extra toward a single balance -- the highest rate first to save the most interest, or the smallest balance first for quicker wins -- and roll that payment onto the next card when it's gone.`,
      },
      {
        q: `What's the monthly payment to pay off ${money(d.amount)} in three years?`,
        a: `About ${cents(t36.payment)} a month at ${d.apr}% APR, with about ${money(t36.totalInterest)} of interest in total.`,
      },
    ],
  }
}

function debt20k(d: DebtPageData): FeaturedContent {
  const min = d.scenarios[0]
  const t36 = d.targets.find((t) => t.months === 36)!
  const at12 = d.rateComparison.find((r) => r.apr === 12)!
  const atBase = d.rateComparison.find((r) => r.apr === d.apr)!
  const saved = Math.round(atBase.totalInterest - at12.totalInterest)
  return {
    sections: [
      {
        heading: "At $20,000, the interest rate is the biggest lever",
        paragraphs: [
          `On ${money(d.amount)} at ${d.apr}% APR, about ${money(d.monthlyInterestAtStart)} of the first month's payment goes to interest before any of it reduces the balance. Bringing the rate down is worth more here than at smaller balances.`,
          `A three-year plan at ${d.apr}% costs about ${cents(atBase.payment)} a month and ${money(atBase.totalInterest)} in interest. At 12% -- a rate some borrowers with good credit can get on a debt consolidation loan -- it's about ${cents(at12.payment)} a month and ${money(at12.totalInterest)}. That's about ${money(saved)} saved for making the same kind of payments.`,
        ],
      },
      {
        heading: "Consolidation only works if the cards stay paid off",
        paragraphs: [
          `A consolidation loan replaces several card balances with one fixed payment and one end date. The catch: the cards are suddenly back to zero. If they fill up again, you end up with the loan and new card debt. Before consolidating, decide what happens to those cards -- many people keep the oldest one open for their credit history and put it away.`,
          `Check the loan's origination fee and its real APR (which includes fees), and compare it with what you're paying now. A lower payment that comes from a longer term, not a lower rate, can cost more in the end.`,
        ],
      },
      {
        heading: "Minimum payments on $20,000",
        paragraphs: [
          `With a minimum-style payment of ${money(min.monthlyPayment)} a month, this balance takes about ${years(min.months)} to clear and costs about ${money(min.totalInterest)} in interest. ${
            d.salaryFor36
              ? `The three-year payment of ${cents(t36.payment)} fits inside the 50/30/20 savings-and-debt share starting at about a ${money(d.salaryFor36.amount)} salary.`
              : `Moving to a fixed three-year payment of ${cents(t36.payment)} changes that completely.`
          }`,
          `Before anything else, it's worth calling each card issuer. Some will lower a rate for a customer who asks, and many have hardship programs that reduce the rate or the payment for a while if your income has dropped. One phone call can make every number on this page smaller.`,
        ],
      },
    ],
    faqs: [
      {
        q: `Is a debt consolidation loan a good idea for ${money(d.amount)}?`,
        a: `It can be, if the loan's APR (including fees) is clearly lower than your cards and you stop using the cards. At 12% instead of ${d.apr}%, a three-year plan on ${money(d.amount)} saves about ${money(saved)} in interest.`,
      },
      {
        q: `How much interest will ${money(d.amount)} of credit card debt cost?`,
        a: `At ${d.apr}% APR it builds about ${cents(d.dailyInterestAtStart)} of interest a day. Paid off over three years, the total interest is about ${money(atBase.totalInterest)}; paying only a minimum-style ${money(min.monthlyPayment)} a month, it's about ${money(min.totalInterest)}.`,
      },
    ],
  }
}

export function featuredDebtContent(d: DebtPageData): FeaturedContent | null {
  if (d.amount === 5_000) return debt5k(d)
  if (d.amount === 10_000) return debt10k(d)
  if (d.amount === 20_000) return debt20k(d)
  return null
}
