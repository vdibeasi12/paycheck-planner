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

// Jan 2 2027: $70k, $80k, $120k and $140k added (see salary70k below).
export const FEATURED_SALARY_AMOUNTS = [40_000, 50_000, 60_000, 70_000, 80_000, 120_000, 140_000]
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

// Jan 2 2027: Search Console showed these four salaries earning more search
// impressions than any other page on the site ($120k at position 10, $140k
// at 12, $70k at 19, $80k at 26) right before the Dec 7 noindex took them
// out. Vince approved bringing them back with writing of their own, the
// same standard as $40k-$60k.

function salary70k(d: SalaryPageData): FeaturedContent {
  const { breakdown: b, split, bracket, retirement, paychecks, payoffExample, rent } = d
  const overLine = Math.max(0, d.amount - bracket.startsAtGross)
  const contributionYear = retirement.monthlyContribution * 12
  return {
    sections: [
      {
        heading: "Only a sliver of $70,000 is taxed at the higher rate",
        paragraphs: [
          `${money(d.amount)} sits just past the start of the ${pct(bracket.rate)} federal bracket. For a single filer in ${b.taxYear}, the higher rate begins at about ${money(bracket.startsAtGross)} of salary, so only the last ${money(overLine)} or so of your pay is taxed at ${pct(bracket.rate)}. Everything below that line is taxed exactly as it would be on a smaller paycheck.`,
          `That also explains why a modest retirement contribution does more here than people expect. A ${retirement.percent}% traditional 401(k) contribution is about ${money(contributionYear)} a year -- more than the slice above the line -- so part of it comes off income that would have been taxed at ${pct(bracket.rate)}. Your take-home drops about ${money(retirement.monthlyTakeHomeDrop)} a month, not the full ${money(retirement.monthlyContribution)}.`,
        ],
      },
      {
        heading: "How the paychecks line up with the rent",
        paragraphs: [
          `Paid every two weeks, ${money(d.amount)} comes to about ${money(paychecks.biweekly)} per check; paid twice a month, about ${money(paychecks.semimonthly)}. Rent of ${money(rent.comfortable)} (25% of gross) takes most of one biweekly check, which is the most common way people at this salary split things: one paycheck covers housing, the other covers everything else.`,
          `The catch with biweekly pay is that a month usually has two paychecks but rent is due once. Setting aside half the rent from each check, rather than paying it all from whichever one lands first, keeps the other bills from getting squeezed in the weeks after rent day.`,
        ],
      },
      {
        heading: "What $70,000 can do to a credit card balance",
        paragraphs: [
          `The 50/30/20 split on ${money(b.netMonthly)} of monthly take-home puts ${money(split.needs)} toward needs, ${money(split.wants)} toward wants and ${money(split.savingsAndDebt)} toward savings and debt. That last number is the one that changes lives.`,
          payoffExample.nonAmortizing
            ? `Pointed at a credit card, it clears a typical balance far faster than minimum payments ever would.`
            : `Sent at a ${money(payoffExample.startingBalance)} credit card at ${payoffExample.apr}% APR, ${money(split.savingsAndDebt)} a month clears it in about ${years(payoffExample.months)} with roughly ${money(payoffExample.totalInterest)} of interest. On minimum payments the same card can take many years. At this income, a card balance is a short project, not a long sentence -- if the money is actually pointed at it.`,
        ],
      },
    ],
    faqs: [
      {
        q: `How much is ${money(d.amount)} a year biweekly?`,
        a: `About ${money(paychecks.biweekly)} per paycheck after estimated ${b.taxYear} federal income tax, Social Security and Medicare, paid 26 times a year. Twice-a-month pay works out to about ${money(paychecks.semimonthly)} per paycheck.`,
      },
      {
        q: `Is ${money(d.amount)} a year good money for one person?`,
        a: `It's comfortable in most of the country. Take-home is about ${money(b.netMonthly)} a month, rent near ${money(rent.comfortable)} leaves a full 50/30/20 budget with ${money(split.savingsAndDebt)} a month for savings and debt, and only the top ${money(overLine)} of the salary is taxed at ${pct(bracket.rate)}.`,
      },
    ],
  }
}

function salary80k(d: SalaryPageData): FeaturedContent {
  const { breakdown: b, paychecks, hourly, emergencyFund, split, rent } = d
  const carMax = Math.round((d.amount / 12) * 0.1)
  const threePaycheckBonus = paychecks.biweekly * 2
  return {
    sections: [
      {
        heading: "$80,000 a year, paycheck by paycheck",
        paragraphs: [
          `Here is what ${money(d.amount)} looks like after estimated ${b.taxYear} federal income tax, Social Security and Medicare, for a single filer with no state income tax: about ${money(paychecks.weekly)} a week, ${money(paychecks.biweekly)} every two weeks, ${money(paychecks.semimonthly)} twice a month, or ${money(paychecks.monthly)} once a month. Before tax, it works out to ${cents(hourly.gross)} an hour.`,
          `If you live in a state with an income tax, or your employer takes out health insurance or retirement contributions, your actual check will be smaller. Those deductions vary too much to guess, so start from your latest pay stub and use these figures as the ceiling.`,
        ],
      },
      {
        heading: "The two bonus paychecks most people waste",
        paragraphs: [
          `Biweekly pay means 26 paychecks a year, not 24. Two months each year bring a third check, and at this salary those two extra checks are worth about ${money(threePaycheckBonus)} together. Because your regular bills are already covered by the usual two checks, that money is free to do whatever you decide in advance.`,
          `Decided in advance is the key. Left alone, a third paycheck tends to disappear into a nicer weekend. Pointed at a goal -- six months of expenses (about ${money(emergencyFund.sixMonths)} here), a card balance, or next year's car insurance -- it moves a goal forward by weeks each time.`,
        ],
      },
      {
        heading: "How much car fits an $80,000 budget",
        paragraphs: [
          `A widely used rule for car buying is 20/4/10: put 20% down, finance for no more than four years, and keep the total monthly cost of the car -- payment plus insurance -- under 10% of gross income. On ${money(d.amount)} that ceiling is about ${money(carMax)} a month.`,
          `Stacked on rent of ${money(rent.comfortable)}, that still leaves the ${money(split.savingsAndDebt)} a month the 50/30/20 split sets aside for savings and debt. Stretching to a six- or seven-year loan to afford a pricier car is where budgets at this income usually start to slip: the payment looks fine, but the loan outlasts the car's best years.`,
        ],
      },
    ],
    faqs: [
      {
        q: `What is ${money(d.amount)} a year biweekly after taxes?`,
        a: `About ${money(paychecks.biweekly)} per paycheck, before any state tax, health insurance or retirement deductions. Weekly pay is about ${money(paychecks.weekly)} and twice-a-month pay about ${money(paychecks.semimonthly)}.`,
      },
      {
        q: `How much car can I afford on ${money(d.amount)} a year?`,
        a: `Using the 20/4/10 rule, keep the car payment plus insurance under about ${money(carMax)} a month (10% of gross monthly pay), with 20% down and a loan of four years or less.`,
      },
    ],
  }
}

function salary120k(d: SalaryPageData): FeaturedContent {
  const { breakdown: b, bracket, roomToNextBracket, split, keepPerThousand } = d
  const nextRate = bracket.nextRate
  const savedPerThousand = Math.round(1000 * bracket.rate)
  const yearlySavings = split.savingsAndDebt * 12
  return {
    sections: [
      {
        heading: "One raise away from the 24% bracket",
        paragraphs: [
          roomToNextBracket !== null && nextRate !== null
            ? `At ${money(d.amount)}, the last dollars of your salary are taxed at ${pct(bracket.rate)}, and the ${pct(nextRate)} bracket begins only about ${money(roomToNextBracket)} higher. A raise or bonus past that point means the dollars above the line are taxed at ${pct(nextRate)} -- the dollars below it are not touched.`
            : `Your top dollars are taxed at ${pct(bracket.rate)}, and only the dollars above each bracket line are ever taxed at the higher rate.`,
          `Right now you keep about ${money(keepPerThousand)} of each extra $1,000 after federal tax, Social Security and Medicare. That is still most of it, which is why turning down overtime or a raise to "stay in a lower bracket" never makes sense.`,
        ],
      },
      {
        heading: "Every pre-tax dollar saves you real money here",
        paragraphs: [
          `Because your top dollars sit in the ${pct(bracket.rate)} bracket, each $1,000 you move into a traditional 401(k) or HSA lowers your federal income tax by about ${money(savedPerThousand)}. That tax break is the same whether you contribute 1% or the yearly maximum, so it pays to find out how much your plan allows and how much of it you're using.`,
          `If you would cross into the next bracket with a raise, pre-tax contributions can also keep more of the new money in the lower bracket. Check your employer match first -- it's the highest return available to you -- then decide how much more to add.`,
        ],
      },
      {
        heading: "Why six figures can still feel tight",
        paragraphs: [
          `Take-home at ${money(d.amount)} is about ${money(b.netMonthly)} a month. That's a strong income, yet many people at this level still feel like the money runs out before the next paycheck. The usual reason isn't one big expense -- it's that every category grew a little when the income did: a bigger apartment, a newer car, more subscriptions and dinners out.`,
          `The 50/30/20 split gives ${money(split.wants)} a month to wants and ${money(split.savingsAndDebt)} to savings and debt -- about ${money(yearlySavings)} a year. Moving that savings share out automatically on payday, before it can blend into spending, is what makes a six-figure salary actually build wealth.`,
        ],
      },
    ],
    faqs: [
      {
        q: `What is ${money(d.amount)} a year after taxes per month?`,
        a: `About ${money(b.netMonthly)} a month after estimated ${b.taxYear} federal income tax, Social Security and Medicare, for a single filer with no state income tax -- roughly ${money(b.netBiweekly)} per biweekly paycheck.`,
      },
      {
        q: `How much tax does a 401(k) save on ${money(d.amount)}?`,
        a: `Each $1,000 contributed to a traditional 401(k) lowers federal income tax by about ${money(savedPerThousand)} at this salary, because your top dollars are taxed at ${pct(bracket.rate)}.`,
      },
    ],
  }
}

function salary140k(d: SalaryPageData): FeaturedContent {
  const { breakdown: b, rent, emergencyFund, split, keepPerThousand, roomToNextBracket, bracket } = d
  const rentGap = Math.round(rent.thirtyPercent - rent.comfortable)
  const rentGapYear = rentGap * 12
  return {
    sections: [
      {
        heading: `Just because a landlord approves ${money(rent.landlordMax)} rent doesn't mean you should`,
        paragraphs: [
          `At ${money(d.amount)}, most landlords will approve you for rent up to about ${money(rent.landlordMax)} a month, and the 30% rule lands on the same number. That's ${rent.thirtyPercentShareOfTakeHome}% of the ${money(b.netMonthly)} you actually take home.`,
          `Choosing a place closer to ${money(rent.comfortable)} frees about ${money(rentGap)} a month, or ${money(rentGapYear)} a year. Over a three-year lease that is the difference between starting your next move with a large down payment saved and starting it from zero. High earners rarely go broke from one bad decision; they go flat from fixed costs that were set too high.`,
        ],
      },
      {
        heading: "Six months of cushion, because the stakes are higher",
        paragraphs: [
          `Bigger incomes usually come with bigger fixed costs, and higher-paying roles can take longer to replace after a layoff. That's why six months of expenses, not three, is the better target here: about ${money(emergencyFund.sixMonths)} at this salary's needs budget.`,
          `Kept in a high-yield savings account, that fund earns interest while it waits, and it turns a job search into an inconvenience instead of an emergency. Once it's full, everything the budget sets aside can go to retirement and other goals without a nagging "what if."`,
        ],
      },
      {
        heading: `Where ${money(split.savingsAndDebt)} a month can go`,
        paragraphs: [
          `The 50/30/20 split on this income sets aside ${money(split.savingsAndDebt)} a month for savings and extra debt payments. With no high-interest debt, that is roughly ${money(split.savingsAndDebt * 12)} a year to divide between the emergency fund, retirement accounts and shorter-term goals like a home.`,
          roomToNextBracket !== null && bracket.nextRate !== null
            ? `Your top dollars are taxed at ${pct(bracket.rate)}, and the ${pct(bracket.nextRate)} bracket doesn't begin until about ${money(roomToNextBracket)} more of salary, so raises in the next few years keep about ${money(keepPerThousand)} of every extra $1,000 after federal tax, Social Security and Medicare.`
            : `Raises keep about ${money(keepPerThousand)} of every extra $1,000 after federal tax, Social Security and Medicare.`,
        ],
      },
    ],
    faqs: [
      {
        q: `How much rent can I afford making ${money(d.amount)}?`,
        a: `Up to about ${money(rent.thirtyPercent)} a month under the 30%-of-gross rule, which is also roughly what landlords approve. A more comfortable target is about ${money(rent.comfortable)} (25% of gross), which frees about ${money(rentGap)} a month for savings.`,
      },
      {
        q: `How big should my emergency fund be on ${money(d.amount)}?`,
        a: `About ${money(emergencyFund.sixMonths)} for six months of needs, or ${money(emergencyFund.threeMonths)} for three. Six months is the safer target at higher incomes, where fixed costs are larger and job searches can take longer.`,
      },
    ],
  }
}

export function featuredSalaryContent(d: SalaryPageData): FeaturedContent | null {
  if (d.amount === 40_000) return salary40k(d)
  if (d.amount === 50_000) return salary50k(d)
  if (d.amount === 60_000) return salary60k(d)
  if (d.amount === 70_000) return salary70k(d)
  if (d.amount === 80_000) return salary80k(d)
  if (d.amount === 120_000) return salary120k(d)
  if (d.amount === 140_000) return salary140k(d)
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
