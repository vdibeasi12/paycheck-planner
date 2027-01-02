// lib/blog.ts
// Typed, version-controlled blog content -- no CMS needed. Add a new post by
// appending to POSTS below; the listing page, individual post pages, and the
// sitemap all pick it up automatically.

export type BlogCategory =
  | "Paychecks"
  | "Budgeting"
  | "Debt"
  | "Saving"
  | "Credit"
  | "Financial Freedom"

export type BlogPost = {
  slug: string
  title: string
  category: BlogCategory
  excerpt: string
  // ISO date string (YYYY-MM-DD). Used for display and for sitemap lastmod.
  // Posts with a future date are queued -- they stay out of the listing,
  // sitemap, and their own page 404s -- until that date arrives. No redeploy
  // needed when a queued post goes live; the date check runs per request.
  publishedAt: string
  // Markdown. Rendered to HTML at request time via `marked`.
  content: string
  // Slug into lib/calculators.ts CALCULATORS -- the single most relevant free
  // tool for this post's topic. Rendered as an internal link (post -> tool
  // -> signup) on the post page. Omit when no calculator is a natural fit;
  // the post page falls back to a generic "browse all calculators" link.
  relatedCalculator?: string
  // Show the "Get the app" card (QR code on desktop, store buttons on a
  // phone) right under the article. See app/components/GetAppCard.tsx.
  showAppCard?: boolean
  // Jan 2 2027: the date a post was last substantially revised (YYYY-MM-DD).
  // Used for the "Updated" line, the article's dateModified and the sitemap.
  updatedAt?: string
  // Jan 2 2027: questions answered in the post, shown under it and sent to
  // Google as FAQ structured data. Only questions the visible page answers.
  faqs?: Array<{ q: string; a: string }>
  // Jan 2 2027: which Paycheck Planner feature the post's call-outs promote
  // (lib/blogPitches.ts). Defaults by category; "none" turns them off.
  pitch?: "safeToSpend" | "payoff" | "credit" | "paychecks" | "savings" | "freedom" | "none"
}

export const POSTS: BlogPost[] = [
  {
    slug: "debt-snowball-vs-debt-avalanche",
    title: "Debt Snowball vs. Debt Avalanche: Which Pays Off Debt Faster?",
    category: "Debt",
    relatedCalculator: "debt-payoff",
    excerpt:
      "Two proven strategies, two very different psychological approaches. Here's exactly how each one works, with real numbers.",
    publishedAt: "2026-08-10",
    content: `Paying off multiple debts at once raises an obvious question: which one do you attack first? Two strategies dominate the conversation, and they optimize for genuinely different things.

## The Debt Avalanche

List every debt by **interest rate**, highest to lowest. Pay minimums on everything except the highest-rate debt, and throw every extra dollar at that one until it's gone. Then move to the next-highest rate.

This is the mathematically optimal approach -- it minimizes the total interest you pay over the life of every debt, full stop. If you owe $2,800 at 25.99% and $14,000 at 8.25%, the avalanche has you crushing the 25.99% balance first, even though it's the smaller number.

## The Debt Snowball

List every debt by **balance**, smallest to largest, ignoring interest rate entirely. Pay minimums on everything except the smallest balance, and throw every extra dollar at that one until it's gone.

This is not the mathematically optimal approach. It will, in almost every case, cost you more in total interest than the avalanche. But it has one major advantage: you eliminate an entire debt, completely, faster. That first "paid in full" moment is a real psychological win, and for a lot of people, that early momentum is the difference between sticking with a payoff plan and abandoning it three months in.

## So which one is actually faster?

"Faster" depends on what you're measuring:

- **Total time debt-free:** nearly identical between the two methods in most cases -- the order you pay things off in doesn't change how much total money is going toward debt each month.
- **Total interest paid:** avalanche wins, sometimes by a meaningful margin if you're carrying a high-rate balance like a credit card alongside lower-rate debt like a car loan or student loan.
- **Time to your first debt being fully gone:** snowball wins, often by months, since it targets your smallest balance regardless of rate.

## There's no wrong answer here

If you're confident you'll stay disciplined either way, the avalanche saves you real money. If you've started and stopped debt payoff before, the snowball's early wins might be what actually gets you to the finish line. Both are dramatically better than no plan at all.

Paycheck Planner runs both strategies side by side against your actual debts, so you can see your real payoff date and real total interest under each approach before you commit to one.

Want the short version, plus why minimum payments make this decision matter more than it seems? See [Why minimum payments keep you in debt longer than you think](/university/debt/why-minimum-payments-keep-you-in-debt-longer) in Paycheck Planner University.`,
  },
  {
    slug: "how-long-to-pay-off-credit-card-debt",
    title: "How Long Will It Take to Pay Off My Credit Card Debt?",
    category: "Credit",
    relatedCalculator: "debt-payoff",
    pitch: "credit",
    excerpt:
      "At 22% APR, a $5,000 balance takes about 34 months at $200 a month and about 11 years at $100. Here's the table, the formula, and how to shorten it.",
    publishedAt: "2026-08-24",
    updatedAt: "2027-01-02",
    content: `**The short answer:** at a typical 22% APR, a $5,000 credit card balance takes about **34 months** to pay off at $200 a month, with about **$1,750** in interest. At $100 a month it takes more than **11 years** and costs about **$8,700** in interest -- more than the balance itself. Three numbers decide your timeline: the balance, the interest rate, and the monthly payment.

## Payoff time by balance and payment (22% APR)

Each cell shows how long a fixed monthly payment takes to clear the balance, and the total interest along the way. No new charges are added.

| Balance | $100/month | $200/month | $300/month | $500/month |
|---|---|---|---|---|
| $2,000 | 26 months, $514 | 12 months, $230 | 8 months, $153 | 5 months, $97 |
| $5,000 | 11.4 years, $8,678 | 34 months, $1,750 | 21 months, $1,022 | 12 months, $574 |
| $10,000 | Never (interest is ~$183/month) | 11.4 years, $17,356 | 52 months, $5,596 | 26 months, $2,571 |

Look at the $10,000 row: at $100 a month the balance never goes down, because the card charges about $183 of interest every month. Any payment below the monthly interest just keeps the debt alive.

## How much does the interest rate matter?

Here is the same $5,000 balance at $200 a month, at different rates:

- **18% APR:** 32 months, about $1,314 in interest
- **22% APR:** 34 months, about $1,750
- **26% APR:** 37 months, about $2,280
- **29.99% APR:** 40 months, about $2,943

Going from 29.99% to 18% saves more than $1,600 on the same payment. That's why a lower rate -- through a balance transfer, a hardship program, or simply asking your issuer -- is worth a phone call.

## Why minimum payments are a trap

Credit card minimum payments are usually a small percentage of the balance (often about 1% plus that month's interest), so the minimum shrinks as the balance shrinks. That feels convenient, but it stretches the debt out for years.

Take a $5,000 balance at 22% APR paid with a minimum of roughly 1% of the balance plus interest. Paying only the minimum, it takes **about 19 years** and costs **around $8,100** in interest. Switching to a fixed $150 a month instead finishes in about **4.3 years** with about **$2,800** of interest. The single biggest improvement you can make is to stop letting the minimum shrink: pick a fixed amount and keep paying it.

## The formula, if you want to check it yourself

For a fixed monthly payment, the number of months is:

**months = -ln(1 - (r x B) / P) / ln(1 + r)**

where **B** is the balance, **P** is the monthly payment, and **r** is the monthly rate (APR / 12 / 100). For $5,000 at 22% APR and $200 a month, r is about 0.01833, so months = -ln(1 - 91.67 / 200) / ln(1.01833), which is about 34. If **r x B** is bigger than **P**, the payment doesn't cover the interest and the balance never reaches zero.

## Five ways to shorten the timeline

1. **Pay a fixed amount, not the minimum.** Even $50 above the minimum changes the math meaningfully.
2. **Stop adding new charges.** New purchases push the payoff date back every month.
3. **Lower the rate.** A 0% balance transfer can work if you check the fee (often 3% to 5%) and can clear it before the promo ends.
4. **Pay every payday.** Splitting the payment across paychecks lowers the average balance interest is charged on, and paying half every two weeks adds up to one extra full payment a year.
5. **Use the avalanche with more than one card.** Send extra money to the highest-rate card first (see [snowball vs. avalanche](/blog/debt-snowball-vs-debt-avalanche)).

## Where to start today

Find your balance and APR on your latest statement, pick a fixed monthly payment you can actually keep, and set it to pay automatically the day after payday. Then check that the payment still leaves every other bill covered until your next paycheck -- that's the part most payoff calculators skip.

For more on turning an estimate into a firm target, see [Calculating your real debt-free date](/university/debt/calculating-your-real-debt-free-date) in Paycheck Planner University.`,
    faqs: [
      {
        q: "How long does it take to pay off $5,000 on a credit card?",
        a: "At 22% APR with no new charges, about 34 months at $200 a month (about $1,750 in interest), 21 months at $300, or 12 months at $500. At $100 a month it takes more than 11 years.",
      },
      {
        q: "How long does it take to pay off $10,000 in credit card debt?",
        a: "At 22% APR, about 26 months at $500 a month (about $2,571 in interest) or 52 months at $300. At $100 a month it never gets paid off, because the monthly interest is about $183.",
      },
      {
        q: "Why is my credit card balance not going down?",
        a: "Your payment is probably close to, or below, the interest charged each month. Monthly interest is roughly the balance times the APR divided by 12. If your payment barely covers that, almost nothing goes to the balance.",
      },
      {
        q: "Does paying my credit card every two weeks help?",
        a: "Yes, a little. Card interest is charged on your average daily balance, so paying sooner lowers it, and paying half your monthly amount every two weeks adds up to 13 full payments a year instead of 12.",
      },
    ],
  },
  {
    slug: "budgeting-biweekly-paycheck-monthly-bills",
    title: "How to Budget on a Biweekly Paycheck When All Your Bills Are Monthly",
    category: "Paychecks",
    relatedCalculator: "biweekly-budget",
    excerpt:
      "Getting paid every two weeks doesn't split evenly into monthly bills -- here's how to build a budget that actually matches your pay schedule.",
    publishedAt: "2026-09-21",
    content: `Roughly 1 in 3 working Americans gets paid biweekly. Almost every bill they owe -- rent, utilities, insurance, subscriptions -- is due monthly. That mismatch is the actual source of a lot of "I don't know where my money went" budgeting confusion, and it has nothing to do with spending too much.

## The math nobody explains

Biweekly means 26 pay periods a year, not 24. Twenty-six divided by two is 13, not 12 -- so twice a year, you get a paycheck that a monthly budget doesn't have a "slot" for. Most months you get two paychecks; two months a year you get three.

If you build your budget assuming every month looks like a normal two-paycheck month, those two three-paycheck months feel like a windfall. If you build your budget assuming every month looks like a three-paycheck month, the other ten months come up short. Both mistakes are common, and both are avoidable once you see the actual pattern.

## Build your baseline off the low month, not the average

The fix: budget your fixed monthly bills (rent, insurance, subscriptions, minimum debt payments) against your **two-paycheck months**, not an average of all 26 checks. That's the number that has to work every single month, because it's the floor.

**Example:** you're paid $1,600 every other Friday.

- Two-paycheck month: $3,200 -- this is your real monthly floor
- Three-paycheck month: $4,800 -- this happens twice a year

Build your entire fixed-bills budget to fit inside $3,200. Whatever's left after bills and normal spending in a two-paycheck month is genuinely your discretionary/savings money. Nothing about your baseline budget should assume the extra $1,600 shows up.

## What to actually do with the "extra" paycheck

When a three-paycheck month arrives, that whole third check is money your baseline budget doesn't need for bills -- which makes it one of the highest-leverage windfalls you'll get all year, because it's completely predictable. Common uses, in rough order of priority:

1. **Top off or start an emergency fund** if you don't have one yet.
2. **Extra principal payment** on whichever debt you're targeting (avalanche or snowball).
3. **Pre-fund next month's known expense** -- an annual insurance premium, a holiday season, a car registration.

The mistake to avoid is treating it like normal spending money just because it landed in the account like every other paycheck does.

## Find your own three-paycheck months

They're not the same for everyone -- it depends on which Friday (or other day) your pay cycle lands on. Look at your last 12-14 pay dates and count forward; the months with three will repeat every year unless your pay schedule changes.

Paycheck Planner maps your actual pay dates against your bills automatically, so you can see which months are two-paycheck and which are three-paycheck months before they arrive -- not after you've already spent the extra check.`,
  },
  {
    slug: "emergency-fund-how-much",
    title: "How Big Should Your Emergency Fund Actually Be?",
    category: "Saving",
    relatedCalculator: "emergency-fund",
    excerpt:
      "\"3 to 6 months of expenses\" is the standard advice -- but the right number depends on your situation more than that range suggests.",
    publishedAt: "2026-10-05",
    content: `"Save 3 to 6 months of expenses" is the most common piece of financial advice there is, and it's a reasonable starting range. But treating it as a fixed rule ignores that the right number is genuinely different depending on your situation -- and chasing the wrong number can actually work against you.

## Where "3 to 6 months" comes from

The idea is simple: if you lost your income today, how many months could you cover your essential expenses (not your whole lifestyle -- rent, groceries, utilities, insurance, minimum debt payments) before you're in real trouble? Three to six months is roughly how long an average job search takes for a lot of people, so it became the standard benchmark.

## Why the range is so wide

**Lean toward 3 months if:**
- You have dual income in your household (a partner's income is a backstop)
- Your job/industry has low layoff risk or you have in-demand skills
- You don't have dependents relying solely on your income

**Lean toward 6+ months if:**
- You're the sole income for your household
- You're self-employed, commission-based, or in a volatile industry
- You have dependents (kids, an aging parent) whose expenses don't pause if your income does
- Your job search would realistically take longer than average (specialized field, relocating required, etc.)

There's no penalty for landing between these -- 4 or 5 months is a completely reasonable target for a lot of people.

## The tension with debt payoff

Here's the part most advice skips: if you're carrying high-interest debt, is it smarter to fully fund 6 months of expenses first, or attack the debt first?

A common middle ground that works well in practice:

1. **Starter emergency fund: $1,000.** Enough to cover a real surprise (car repair, medical bill) without reaching for a credit card.
2. **Attack high-interest debt** (anything above roughly 7-8%) aggressively while the starter fund sits untouched.
3. **Build the full 3-6 month fund** once high-interest debt is gone.

The logic: a $1,000 buffer stops most emergencies from becoming new debt, and the interest you're paying on high-rate debt while "fully funding" a 6-month emergency fund first usually costs more than the peace of mind is worth. Low-interest debt (most mortgages, some student loans) doesn't carry the same urgency -- building savings alongside those is reasonable.

## A concrete example

Monthly essential expenses: $2,800.

- 3-month fund: $8,400
- 6-month fund: $16,800

If you're saving $300/month toward this after the $1,000 starter fund, that's roughly 25 months to a 3-month fund, or just over 4 years to a full 6-month fund. Seeing the real timeline -- not just the target number -- is often what makes the plan feel achievable instead of abstract.

Paycheck Planner's goals feature tracks progress toward a specific emergency fund target against your real paychecks, so "3 to 6 months" becomes an actual dollar number and date instead of a vague guideline.`,
  },
  {
    slug: "what-does-financial-freedom-cost",
    title: "What Does \"Financial Freedom\" Actually Cost? A Realistic Number, Not $1 Million",
    category: "Financial Freedom",
    relatedCalculator: "savings-goal",
    excerpt:
      "The flat $1 million target gets repeated everywhere. It's not wrong for everyone -- but it's not right for most people either. Here's the actual math.",
    publishedAt: "2026-10-19",
    content: `"You need a million dollars to retire" gets repeated so often it's treated as a fact. It's not one -- it's a coincidence that works for some people and is way off for most others, because the real number depends entirely on how much you actually spend, not a round number that sounds big.

## The rule that actually matters: 25x

The commonly used shorthand (often called the "4% rule," from a 1994 study on safe withdrawal rates) is this: you need roughly **25 times your annual expenses** invested to sustain withdrawals indefinitely, historically speaking. Not 25x your income -- 25x what you actually spend in a year.

That distinction matters enormously, because two people earning the same income can have wildly different expenses.

## Running the actual numbers

- Annual expenses of **$40,000/year** → target is **$1,000,000**
- Annual expenses of **$60,000/year** → target is **$1,500,000**
- Annual expenses of **$80,000/year** → target is **$2,000,000**
- Annual expenses of **$30,000/year** → target is **$750,000**

The person spending $40k/year does land close to the famous $1 million -- that's likely where the popular number came from. But someone with lower expenses needs meaningfully less, and someone with higher expenses needs meaningfully more. The flat number was never really the point; the ratio is.

## Debt payoff moves this number twice, not once

This is the part that rarely gets mentioned: eliminating debt doesn't just free up cash flow today -- it lowers your required "financial freedom" number too, because it lowers your future annual expenses.

**Example:** you're carrying $400/month in debt payments ($4,800/year) as part of your current expenses.

- Pay it off, and your annual expenses used in the 25x calculation drop by $4,800/year
- That alone lowers your financial freedom target by **$120,000** ($4,800 × 25)

Debt payoff is functionally a double win toward this goal: money that used to go to a creditor can now go toward investing, *and* the target you're investing toward gets smaller at the same time.

## This isn't just a retirement number

"Financial freedom" doesn't have to mean full retirement. The same 25x math applies to smaller, more flexible goals -- covering your expenses with investment income so a job becomes optional rather than mandatory, being able to take a lower-paying but more fulfilling role, or simply not being one missed paycheck away from a crisis.

## Where to actually start

1. Get a real number for your current annual essential expenses -- not income, expenses.
2. Multiply by 25 for a full-freedom target, or by a smaller multiple (like 10-15x) for a partial-freedom cushion.
3. Attack high-interest debt first -- it lowers the target and frees up the cash to invest toward it, simultaneously.

Paycheck Planner tracks your real spending and debt payoff progress together, so you can see both halves of this equation moving at once instead of guessing at a number that was never really about you in the first place.`,
  },
  {
    slug: "credit-utilization-ratio-explained",
    title: "Credit Utilization Ratio, Explained: Why 30% Is a Myth",
    category: "Credit",
    excerpt:
      "\"Keep utilization under 30%\" is repeated everywhere -- but it's not the target that actually gets you the best credit score.",
    publishedAt: "2026-11-02",
    content: `Credit utilization -- how much of your available credit you're actually using -- is one of the biggest factors in your credit score, second only to payment history. The "keep it under 30%" advice is repeated so often it's treated as the target. It isn't. It's closer to the *danger line*.

## What utilization actually is

Utilization = your credit card balances ÷ your total credit limits, expressed as a percentage.

**Example:** you have two cards with a combined $10,000 limit. Your combined balance is $2,500. Your utilization is 25%.

There are two versions of this number that both matter:

- **Overall utilization** -- all your balances against all your limits combined.
- **Per-card utilization** -- each individual card's balance against its own limit.

Scoring models look at both. A single maxed-out card can hurt your score even if your overall utilization looks fine, because per-card utilization is checked separately.

## Why 30% is the wrong target

30% is roughly the point where utilization starts noticeably hurting your score -- it's a ceiling to stay under, not a target to aim for. The people with the highest credit scores are typically sitting well below that, commonly in the **1-10% range**. Some of the very best scores belong to people using single-digit percentages, not people bumping right up against 30%.

Rough guide (real impact varies by scoring model and individual credit history):

- **Under 10%:** best range for score impact
- **10-30%:** fine, but not optimal
- **30-50%:** starts meaningfully dragging the score down
- **50%+:** significant negative impact

## The timing trick almost nobody knows

Utilization is typically calculated from your **statement closing date** balance -- not your due date, and not "whatever it is right now." You can pay your card off in full every month (avoiding all interest) and still show high utilization, if your statement happened to close right after a big purchase.

**The fix:** pay down your balance *before* the statement closing date, not just before the due date. Most issuers show this date in your account, often labeled separately from the payment due date. Paying early relative to that date is what actually lowers the utilization number that gets reported.

## A real example

$8,000 total limit across your cards, $2,000 current balance = 25% utilization.

Paying down to $500 before your statement closes drops that to about 6% -- a meaningful jump into the best-scoring range, achievable with a single well-timed payment, no new debt payoff required.

## Where debt payoff and utilization overlap

Paying down credit card balances helps in two ways at once: it reduces the interest you're paying (see the debt avalanche/snowball math), and it lowers utilization, which can improve your score -- which in turn can qualify you for better rates on future credit. It's one of the few places in personal finance where a single action compounds in two directions simultaneously.

Paycheck Planner's debt tools show your real balances against your real limits, so you can see your utilization moving alongside your actual payoff progress.`,
  },
  {
    slug: "debt-consolidation-when-it-works",
    title: "Debt Consolidation: When It Actually Saves You Money (and When It Doesn't)",
    category: "Debt",
    relatedCalculator: "debt-payoff",
    excerpt:
      "Consolidation can genuinely help -- or quietly cost you more while feeling like progress. Here's how to tell which one you're looking at.",
    publishedAt: "2026-11-16",
    content: `Debt consolidation gets pitched as a clean fix: combine several debts into one, simplify your life, maybe lower your rate. Sometimes that's exactly what happens. Other times it extends your timeline, adds fees, and quietly costs more overall while feeling like progress because there's only one payment to think about now.

## What consolidation actually is

Most commonly, one of two things:

- **A personal loan** used to pay off multiple credit cards, leaving you with one fixed-rate, fixed-term loan instead of several revolving balances.
- **A balance transfer** to a card offering a 0% (or low) introductory APR, moving existing balances there to pause interest temporarily.

Both replace "several debts" with "one debt." That's the whole appeal. Whether it's actually a good deal depends entirely on the math underneath it.

## When it genuinely helps

**1. Your blended interest rate drops meaningfully.** If your average rate across existing debts is 24% and a consolidation loan offers 12%, that's a real, direct savings -- assuming the term doesn't stretch out so far that the lower rate gets erased (see below).

**2. You have multiple high-rate cards and good enough credit to qualify for a much lower personal loan rate.** The gap between credit card APRs (often 20%+) and personal loan APRs (often single digits to mid-teens for good credit) can be large enough to matter a lot.

**3. A 0% intro balance transfer, paid off before the promo period ends.** If you can realistically clear the balance within the intro window (commonly 12-21 months), this can mean paying close to zero interest during that stretch -- a real, calculable win, as long as the transfer fee (commonly 3-5% of the balance moved) is smaller than the interest you'd have paid otherwise.

## When it doesn't help

**1. The term gets longer, and total interest goes up despite a lower rate.** A lower rate stretched over a much longer term can cost more in total interest than a higher rate paid off faster. Always compare total interest paid, not just the monthly payment or the headline rate.

**2. You don't change the spending pattern that created the debt.** This is the most common failure mode: consolidate the cards, feel like a fresh start, then run the now-empty cards back up -- ending with the consolidation loan *and* new card debt. Consolidation doesn't fix the underlying cash flow gap; it just resets the clock once.

**3. The balance transfer fee outweighs the savings, or the balance isn't paid off before the promo rate expires.** A 5% transfer fee on $6,000 is $300 upfront. If the promo period ends before the balance is clear, the rate can jump to a standard (often high) APR on whatever's left.

## A real comparison

$9,000 in credit card debt at a blended 23% APR, paying $300/month:

- **No consolidation:** roughly 3.5 years, about $3,200 in total interest
- **Consolidated into a 5-year personal loan at 13%:** lower monthly payment, but roughly $3,300 in total interest over the longer term -- essentially a wash, despite the much lower rate, because the term nearly doubled
- **Consolidated into a 3-year personal loan at 13%:** roughly $1,900 in total interest -- a real, meaningful improvement, because the rate dropped *and* the term didn't stretch out

The lower rate only wins if the term doesn't quietly cancel it out. That's the one number worth checking before signing anything.

## The one question that actually matters

Before consolidating anything: "Will my total interest paid, start to finish, actually go down -- not just my monthly payment?" If yes, it's likely a real win. If you're not sure, that's the calculation to run before deciding.

Paycheck Planner runs your existing payoff timeline against a proposed consolidation side by side, so you can see the real total-interest comparison instead of just the monthly payment difference.`,
  },
  {
    slug: "zero-based-budgeting-explained",
    title: "Zero-Based Budgeting Explained: Give Every Dollar a Job",
    category: "Budgeting",
    relatedCalculator: "monthly-budget",
    excerpt:
      "Unlike percentage-based rules like 50/30/20, zero-based budgeting assigns every single dollar a purpose before the month starts. Here's how it actually works.",
    publishedAt: "2026-11-30",
    content: `Zero-based budgeting works differently from percentage-based frameworks like the 50/30/20 rule. Instead of splitting income into broad buckets, every single dollar of income gets assigned a specific job -- rent, groceries, debt payoff, savings, fun money -- until income minus all assignments equals zero. Not "spend less than zero." Exactly zero, on purpose.

## The core idea

"Zero" doesn't mean you have no money left over with nothing to show for it -- it means every dollar has already been *assigned* somewhere, including savings and debt payoff, before the month starts. If income minus assigned categories equals zero, every dollar has a job. Money "left over" and unassigned isn't a bonus -- it's a sign the budget isn't finished yet.

## How it's different from 50/30/20

50/30/20 says: roughly 50% to needs, 30% to wants, 20% to savings -- broad percentage targets, decided once and reused.

Zero-based budgeting says: list every category you actually spend in, assign a specific dollar amount to each one based on your real bills and real goals, and rebuild the list every month since real expenses change month to month (a car registration in one month, a holiday season in another).

Neither is "more correct" -- percentage rules are faster to set up and maintain; zero-based budgets take more upfront effort but give more precise control, especially useful when you're actively working toward a specific goal like debt payoff or a big purchase.

## Building one, step by step

**1. Start with your real monthly take-home income.** Not gross pay -- what actually lands in your account.

**2. List every expense category, not just the big ones.** Rent, utilities, groceries, minimum debt payments, subscriptions, gas, the $40/month you spend on coffee -- if it's a real recurring expense, it gets a line.

**3. Assign every dollar until income minus categories equals zero.** This includes savings and extra debt payments as their own line items, not an afterthought of whatever's left.

**4. Track actual spending against each category through the month.** This is where zero-based budgeting earns its reputation for precision -- overspending in one category has to come from underspending in another, which makes tradeoffs visible in real time instead of only at month's end.

## A real example

$3,400 monthly take-home:

- Rent: $1,200
- Utilities: $180
- Groceries: $450
- Car payment + insurance: $380
- Minimum debt payments: $150
- Extra debt payoff: $400
- Subscriptions: $45
- Dining out: $200
- Emergency fund: $250
- Miscellaneous/fun money: $145

Total: $3,400. Zero left unassigned -- and critically, the $400 extra debt payment and $250 emergency fund contribution are treated as required line items, not optional leftovers that only happen if nothing else came up.

## Why this matters most during debt payoff

The biggest advantage of zero-based budgeting during an active debt payoff push: extra debt payments get a guaranteed line item every single month instead of competing with discretionary spending for whatever happens to be left. That's the difference between "I'll throw extra at debt if there's anything left" (which often means nothing extra happens) and a specific dollar amount decided in advance.

Paycheck Planner lets you build this category-by-category against your real paychecks, so every dollar -- including what goes toward debt -- has a job before the month gets away from you.`,
  },
  {
    slug: "semi-monthly-vs-biweekly-pay",
    title: "Semi-Monthly vs. Biweekly Pay: Why the Difference Actually Matters for Budgeting",
    category: "Paychecks",
    relatedCalculator: "biweekly-budget",
    excerpt:
      "They sound almost identical and get used interchangeably -- but they behave completely differently against a monthly budget.",
    publishedAt: "2026-12-14",
    content: `"Semi-monthly" and "biweekly" get used interchangeably in casual conversation, but they're genuinely different pay schedules -- and the difference changes how you should budget, not just when money lands in your account.

## The actual difference

**Biweekly:** paid every two weeks, on a specific day of the week (every other Friday, for example). This produces **26 pay periods a year**. Because 26 doesn't divide evenly into 12 months, two months a year get three paychecks instead of two.

**Semi-monthly:** paid twice a month, on fixed dates (commonly the 1st and 15th, or the 15th and last day of the month). This produces **exactly 24 pay periods a year** -- always two per month, no exceptions, no three-paycheck months ever.

They're close enough in frequency that people mix up the terms constantly, but "always two paychecks a month" versus "sometimes three" is a real structural difference for budgeting.

## Why this trips people up

If you're semi-monthly, your paycheck amount times 2 is your real, unchanging monthly income -- no surprises, no bonus month. Budgeting is comparatively simple: what you see is what you get, every month, all year.

If you're biweekly, your paycheck amount times 2 is your monthly income in *most* months, but not all of them. Someone who budgets biweekly pay as if it were semi-monthly (just "twice a month" in their head) will misjudge two months a year -- either missing a whole extra paycheck's worth of planning, or treating a normal two-paycheck month as short if they got used to the three-paycheck rhythm.

## A concrete comparison

Same $2,400 gross paycheck amount, two different schedules:

- **Semi-monthly:** $2,400 × 24 = $57,600/year, always $4,800/month, no exceptions.
- **Biweekly:** $2,400 × 26 = $62,400/year -- $4,800/month most months, $7,200 twice a year.

Notice the biweekly schedule actually pays **more per year** for the same per-check amount, because there are 26 checks instead of 24. This is a common source of confusion when people compare job offers quoting a "per paycheck" number without specifying which schedule it's on.

## What to actually do with each

**Semi-monthly:** budget is straightforward -- fixed monthly bills against a fixed monthly income, no special handling needed.

**Biweekly:** budget your fixed bills against the **lower, two-paycheck month** as your baseline (see our biweekly budgeting guide for the full breakdown), and treat the extra paycheck in three-paycheck months as a bonus for debt payoff, savings, or a known upcoming expense -- not baseline spending money.

## Check your own pay stub

If you're not sure which schedule you're on, look at the actual dates: fixed calendar dates (1st/15th) means semi-monthly; a rolling day-of-week (every other Friday) means biweekly. It matters more than it sounds like it should.

Paycheck Planner reads your actual pay schedule -- biweekly, semi-monthly, or otherwise -- and builds your budget around the real dates, so you're never guessing which month is the odd one out.`,
  },
  {
    slug: "envelope-budgeting-digital-cash-stuffing",
    title: "Envelope Budgeting in the Digital Age: The Cash-Stuffing Method Without the Cash",
    category: "Budgeting",
    relatedCalculator: "monthly-budget",
    excerpt:
      "The envelope system works because it makes overspending physically impossible. Here's how to get the same effect without carrying cash.",
    publishedAt: "2026-12-28",
    content: `"Cash stuffing" -- physically dividing paycheck cash into labeled envelopes for each spending category -- has had a real resurgence, largely thanks to social media. The aesthetic is new; the underlying method is decades old, and the reason it works has nothing to do with the cash itself.

## Why the envelope system actually works

The mechanism isn't magic: it's friction. When your "dining out" envelope has $150 in it and it's empty, you're done eating out for the month -- there's no overdraft, no "I'll just put it on the card," no mental math to fudge. The physical limit *is* the budget enforcement.

Compare that to a normal checking account, where every category shares the same pool of money and nothing stops you from spending your grocery budget on something else entirely. The envelope system's real innovation is making categories mutually exclusive and hard-capped.

## The problems with literal cash stuffing

- **No purchase protection or fraud liability** that a card offers.
- **No rewards or cashback** on cash purchases.
- **Physically risky** -- lost or stolen cash is just gone, with no recourse.
- **Doesn't work for bills paid electronically** (rent, utilities, subscriptions) -- most people's biggest expenses.
- **Inconvenient** for a lot of modern spending that's card-only or online.

The trend's popularity is really evidence that people *want* stronger spending guardrails than a typical bank account gives them -- the specific method (literal cash in envelopes) is just one of several ways to get there.

## The digital equivalent

**1. Separate sub-accounts or "buckets" per category.** Many banks and budgeting apps support named sub-accounts within one checking account -- fund each one like an envelope, spend from a debit card linked to a specific bucket if your bank supports it, or manually track balance-per-category if it doesn't.

**2. Category spending caps with real-time tracking.** The digital version of "the envelope is empty" is a category showing $0 remaining -- the friction comes from seeing that number before you spend, not from the cash being physically absent.

**3. A separate account for true discretionary spending only.** Move your "wants" budget (dining out, entertainment, shopping) into a dedicated account at the start of the month, and spend only from that account for those categories. When it's empty, it's empty -- same enforcement as the envelope, without carrying cash.

## A real example

$3,000 monthly take-home, digital envelope setup:

- Needs account (rent, utilities, insurance): $1,500 -- paid automatically, not really a "spending" envelope
- Groceries envelope: $500
- Dining/entertainment envelope: $250
- Debt payoff envelope: $400
- Savings envelope: $350

Each discretionary envelope (groceries, dining, debt, savings) gets funded at the start of the month and tracked independently -- the same hard-cap enforcement as physical cash, without any of cash's downsides.

## The one thing that has to be true either way

Whether it's literal cash or digital categories, the system only works if the caps are checked *before* spending, not reconciled after the fact at month's end. That's the actual behavior change the envelope method is famous for -- the format (cash vs. digital) is just the delivery mechanism.

Paycheck Planner's category budgets work exactly like digital envelopes -- funded from your real paycheck, capped per category, and visible in real time, so you know a category's empty before you're already over it.`,
  },
  {
    slug: "extra-principal-payments-amortization-math",
    title: "How Extra Principal Payments Actually Shorten a Loan (The Math Behind Amortization)",
    category: "Debt",
    relatedCalculator: "debt-payoff",
    excerpt:
      "Extra payments made early in a loan save far more than the same extra payment made later. Here's the amortization math that explains why.",
    publishedAt: "2027-01-11",
    content: `An extra $100 payment in year one of a loan saves more total interest than the same $100 payment in year eight. Same dollar amount, different impact -- and the reason comes down to how amortization actually splits every payment between interest and principal.

## How a normal payment is split

Every fixed loan payment is divided into two parts: interest (what you owe the lender for the privilege of still carrying a balance) and principal (what actually reduces the amount you owe). Early in a loan, the balance is high, so the interest portion of each payment is large and the principal portion is small. As the balance shrinks over time, that split gradually flips -- more of each payment goes to principal, less to interest.

**Example:** a $20,000 loan at 7% over 5 years. The very first payment is split roughly $117 interest / $260 principal. By the final year, a similar-sized payment is split closer to $10 interest / $367 principal. Same payment amount, almost entirely different composition.

## Why extra payments made early matter so much more

An extra payment applied to principal shrinks the balance that all *future* interest gets calculated on -- for the rest of the loan. Make that extra payment in year one, and every remaining payment for the next four years is calculated against a smaller balance. Make the same extra payment in year four, and there's only one year left for the reduced balance to matter.

## A real comparison

$20,000 loan, 7% APR, 5-year term, normal payment ~$396/month.

- **No extra payments:** ~$3,750 total interest over the life of the loan.
- **Extra $100/month starting in month 1:** loan paid off about 14 months early, total interest drops to roughly $2,850 -- **about $900 saved**.
- **Same extra $100/month, but starting in month 37 (year 4) instead:** loan paid off only a couple months early, total interest drops by roughly $150.

The exact same $100/month extra payment saves six times more interest when applied from the start than when applied in the final stretch -- purely because of how much loan term is left for the smaller balance to compound in your favor.

## The one thing to check before making extra payments

Confirm with your lender that extra payments are applied to **principal**, not simply counted as "paying ahead" on your next scheduled payment (which doesn't reduce the balance the same way and barely moves the interest math). Most lenders let you specify this, but it's not always the default, and getting it wrong quietly erases most of the benefit. A small number of loans also carry prepayment penalties -- worth a quick check, though this is uncommon for typical personal loans, credit cards, and most modern mortgages.

## Where this fits into a payoff strategy

This is a big part of why the debt avalanche method (highest interest rate first) tends to save the most money overall -- it's not just about the rate, it's about applying extra payments as early as possible against the balance that's costing you the most, while the maximum amount of term remains for that reduction to keep paying off.

Paycheck Planner's payoff calculator applies extra payments to principal correctly and shows the real amortization impact -- so you can see exactly how much a given extra payment saves based on when you start it, not just a rough estimate.`,
  },
  {
    slug: "high-yield-savings-accounts-worth-it",
    title: "High-Yield Savings Accounts: Is the Extra Percent Actually Worth Switching Banks?",
    category: "Saving",
    relatedCalculator: "savings-goal",
    excerpt:
      "Big banks often pay a fraction of a percent on savings. Online banks routinely pay far more. Here's what that gap is actually worth in real dollars.",
    publishedAt: "2027-01-25",
    content: `Most large traditional banks pay somewhere around 0.01-0.05% APY on standard savings accounts. Many online-only banks pay significantly more on the exact same FDIC-insured deposit. The rate difference sounds small as a percentage; in real dollars on a real balance, it's usually not.

## What APY actually means here

APY (annual percentage yield) is what your money earns in a year, accounting for compounding. It costs you nothing to earn it -- it's not a reward for risk, it's just what the bank pays to hold your deposit. A higher APY on an FDIC-insured account isn't a riskier choice than a lower one; it's the same safety with a better rate.

## The real dollar gap

$10,000 sitting in savings for one year:

- **At 0.05% APY** (typical big-bank savings rate): about **$5** in interest for the year.
- **At 4.5% APY** (a representative online high-yield rate; actual rates move with broader interest rates): about **$450** in interest for the year.

That's not a rounding difference -- it's roughly **$445 in a year, for doing nothing except keeping the money in a different account.** Scale that to a fully-funded 6-month emergency fund of $20,000, and the gap roughly doubles to around $890/year.

## Why the gap exists

Traditional banks with branch networks have higher overhead and often don't need to compete hard on savings rates because of built-in customer inertia. Online-only banks skip the branch overhead and use higher rates specifically to attract deposits. Both are real, regulated banks -- the difference is business model, not risk.

## What you're actually giving up

- **No physical branches** -- if you need in-person service or same-day cash deposits, this is a real limitation.
- **Transfer delay** -- moving money between an online savings account and your everyday checking account typically takes 1-3 business days, not instant.
- **A little more setup effort** -- opening a new account, linking it, and remembering it exists.

For money that's specifically sitting as savings or an emergency fund -- not money you're actively spending day to day -- these tradeoffs are usually minor compared to the rate difference.

## Confirm FDIC insurance either way

Whichever bank you choose, confirm FDIC insurance (or NCUA for credit unions) and that your balance is within the insured limit (currently $250,000 per depositor, per bank, per ownership category). This protection doesn't change based on the interest rate -- a well-known online bank with FDIC insurance is exactly as safe as a big-name branch bank for this purpose.

## Where this fits with debt payoff

If you're carrying high-interest debt (above roughly 7-8%), paying that down almost always beats any savings rate -- the "return" on eliminating a 22% credit card is far higher than even the best savings APY. Once high-interest debt is handled, moving your emergency fund and other savings to a higher-yield account is close to free money for keeping cash exactly as safe as it already was.

Paycheck Planner's goals feature tracks your savings balance and growth toward a target regardless of which bank it lives in, so you can see the real progress -- including the extra interest -- as it happens.`,
  },
  {
    slug: "how-many-credit-cards-should-you-have",
    title: "How Many Credit Cards Should You Actually Have?",
    category: "Credit",
    excerpt:
      "There's no single right number -- but credit mix and account age genuinely factor into your score, which makes \"just get rid of them all\" the wrong instinct too.",
    publishedAt: "2027-02-08",
    content: `There's no universally correct number of credit cards to have. But two real credit-score factors -- credit mix and length of credit history -- mean the instinct to aggressively close cards "to keep things simple" can quietly work against you, just as much as opening too many can.

## The two factors most people don't weigh correctly

**Length of credit history** -- roughly 15% of a typical credit score -- looks at the age of your accounts, including the *average* age across all of them. Your oldest account matters a lot here: closing it doesn't erase that history immediately from your report, but it will eventually stop counting once it drops off, and closing newer cards lowers your average account age sooner.

**Credit mix** -- roughly 10% of a typical score -- rewards having experience with different types of credit (revolving, like cards, versus installment, like a car loan or mortgage). This is a smaller factor, but it's part of why "just have one card and nothing else" isn't automatically optimal either.

Compare that to utilization (see our credit utilization guide), which is roughly 30% of a typical score and the single largest factor most people can actively control month to month.

## Why closing old cards can backfire

Closing your oldest card does two things that can hurt your score: it removes that account's age from your average once it eventually drops off your report, and it reduces your total available credit limit -- which, if you carry any balance anywhere, immediately raises your overall utilization percentage even though your spending didn't change at all.

**Example:** $2,000 in total balances across cards with a combined $10,000 limit (20% utilization). Close a card with a $4,000 limit you rarely use, and the same $2,000 balance is now against a $6,000 limit -- utilization jumps to about 33%, purely from the limit disappearing.

## Why collecting cards isn't automatically good either

Each new application typically triggers a hard inquiry (a small, temporary score dip) and lowers your average account age immediately, since the new card starts at zero. Opening cards you don't need, purely to "build credit mix," usually isn't worth the tradeoff unless there's a genuine reason (a specific rewards structure, a 0% intro APR for a real purpose).

## A practical framework

- **Keep old cards open**, even ones you rarely use -- as long as there's no annual fee working against you, the account age is doing quiet, ongoing work for your score.
- **Don't open new cards just to "have more."** A new card makes sense when there's a specific reason -- meaningfully better rewards for your actual spending, an intro APR you'll genuinely use for a balance transfer or large purchase.
- **If a card does have an annual fee you don't want to keep paying**, ask the issuer about downgrading to a no-fee version of the same card instead of closing it outright -- this often preserves the account age.

## Where this connects to the bigger picture

None of this outweighs the two largest factors in a typical credit score: payment history and utilization. A perfectly optimized number of cards with a single missed payment or maxed-out balance will still score worse than a simpler card setup with a clean payment record and low utilization. Get those two right first; card count and mix are a secondary optimization on top.

Paycheck Planner's debt tools track balances and limits across every card you connect, so you can see your real utilization -- the factor that actually moves the needle most -- as it changes.`,
  },
  {
    slug: "coast-fi-lean-fi-fat-fi-explained",
    title: "Coast FI, Lean FI, and Fat FI: The FIRE Numbers, Explained Simply",
    category: "Financial Freedom",
    relatedCalculator: "savings-goal",
    excerpt:
      "The FIRE movement splits \"financial independence\" into several distinct targets. Here's what each one actually means in real numbers.",
    publishedAt: "2027-02-22",
    content: `"Financial independence" isn't one single number -- the FIRE (Financial Independence, Retire Early) community splits it into a few distinct targets, each answering a slightly different question. Understanding the differences makes the whole concept far more useful than treating it as one giant number to reach.

## Starting point: the 25x rule

As covered in our guide to what financial freedom actually costs, the baseline math is roughly **25 times your annual expenses**, invested, based on commonly cited historical safe withdrawal rate research. Every version below is a variation on that same formula, applied to a different expense number or a different milestone.

## Lean FI

Financial independence calculated against a **minimal, stripped-down expense number** -- covering essentials only, with little room for extras. If your bare-bones annual expenses are $30,000, Lean FI is **$750,000** invested. It's the fastest of the three targets to reach, but it assumes a genuinely lean lifestyle once there, not your current spending with cushion removed only on paper.

## Fat FI

The opposite end -- financial independence calculated against a **comfortable, non-restrictive expense number**, including travel, dining out, and the lifestyle upgrades most people actually want. If that number is $80,000/year, Fat FI is **$2,000,000** invested. It takes longer to reach, but it doesn't require a lifestyle downgrade to sustain.

## Coast FI

A genuinely different concept from the other two: Coast FI is the point where you have **enough already invested that compound growth alone -- with no further contributions -- will reach your full retirement number by a normal retirement age.** You don't stop working at Coast FI; you stop needing to *save* for retirement, because time and market growth will finish the job on their own.

**Example:** at a 7% average annual real return, roughly $178,000 invested at age 35 would grow to about $1,000,000 by age 65 with zero additional contributions. Reaching that $178,000 by 35 is "Coast FI" for a $1,000,000 target -- after that point, income only needs to cover current expenses, not retirement savings on top of them.

This is why Coast FI resonates with a lot of people: it's often reachable well before full financial independence, and reaching it can mean taking a lower-stress job, dropping to part-time, or simply not feeling retirement-savings pressure anymore -- while still working.

## Why debt payoff accelerates all three

Every dollar going toward high-interest debt instead of investing delays all three targets -- but the reverse compounds too: paying off debt faster means investable dollars start compounding sooner, which is exactly what Coast FI depends on most. Two people investing the same total amount over a career end up in very different places if one started 5 years earlier, purely from extra compounding time -- and getting out of debt sooner is often what makes that earlier start possible.

## Picking a target

None of these is "correct" -- they're different questions:

- **Lean FI:** "What's the fastest path to not needing an income at all, if I'm willing to live modestly?"
- **Fat FI:** "What does full independence look like without changing my lifestyle?"
- **Coast FI:** "When can I stop feeling behind on retirement, even if I keep working?"

Paycheck Planner's goals feature tracks your investable savings and debt payoff together, so you can see your real progress toward whichever of these numbers actually matches what you're aiming for.`,
  },
  {
    slug: "50-30-20-budget-rule-explained",
    title: "The 50/30/20 Budget Rule, Explained (With a Real Paycheck Example)",
    category: "Budgeting",
    relatedCalculator: "50-30-20-budget",
    excerpt:
      "One of the simplest budgeting frameworks that exists -- here's how the split actually works against a real paycheck.",
    publishedAt: "2026-09-07",
    content: `The 50/30/20 rule is popular because it's simple enough to do in your head: split your after-tax income into three buckets -- 50% needs, 30% wants, 20% savings and debt paydown.

## The three buckets

**50% -- Needs.** Rent or mortgage, utilities, groceries, minimum debt payments, insurance, transportation to work. Not "things you want to keep" -- things you genuinely cannot skip without a real consequence this month.

**30% -- Wants.** Dining out, subscriptions, hobbies, upgraded versions of things you already have a cheaper option for (the difference between store-brand and name-brand groceries lives here, not in "needs").

**20% -- Savings and extra debt payments.** Emergency fund contributions, retirement savings, and -- importantly -- anything beyond the *minimum* payment on your debts. Minimum debt payments are a "need"; extra principal payments are what this 20% is for.

## A real paycheck example

Take a $3,200 monthly take-home paycheck:

- **Needs (50%): $1,600** -- rent, utilities, groceries, car payment, minimum debt payments, insurance
- **Wants (30%): $960** -- eating out, streaming subscriptions, hobbies, non-essential shopping
- **Savings/extra debt payoff (20%): $640** -- split between an emergency fund and extra payments on whichever debt you're targeting

That $640 is the number worth paying attention to. If you're currently paying only minimums and putting $0 extra toward debt, redirecting even half of that 20% -- $320/month -- toward your highest-rate balance can cut years off a payoff timeline (see the credit card payoff math above).

## Where this rule breaks down

It's a starting point, not a law. A few common situations where the split needs adjusting:

- **High cost-of-living areas** where rent alone eats well past 50% -- the ratios shift, and that's fine, the *categories* still matter even if the percentages don't fit perfectly.
- **Aggressive debt payoff** -- if you're intentionally attacking debt hard, it's common to shrink the "wants" bucket temporarily and push more into the 20% category.
- **Irregular income** -- freelance or commission-based paychecks make a fixed percentage split harder; budgeting off an average or your lowest realistic month works better.

## Making it actually stick

The rule only works if you know what's actually landing in each bucket, paycheck to paycheck -- not as a rough monthly guess. Paycheck Planner breaks down each paycheck as it comes in, so you can see in real numbers whether you're actually hitting your 50/30/20 split or just estimating it.`,
  },
  {
    slug: "how-much-to-save-from-each-paycheck",
    title: "How Much Should You Save From Each Paycheck?",
    category: "Saving",
    relatedCalculator: "savings-goal",
    excerpt:
      "There's no single right percentage -- but there is a right way to figure out your number, in about five minutes.",
    publishedAt: "2027-03-08",
    content: `"Save 20% of your paycheck" is the answer you'll see most often, and it's a fine starting point -- but it's a generic percentage, not a number that accounts for what you're actually saving *for* or what you can actually afford. Here's how to land on a real number instead of a borrowed one.

## Start with what the money is for

"Save more" isn't a plan -- it's a mood. A per-paycheck savings number should map to something specific:

- **No emergency fund yet?** This comes first, before any other savings goal. Even $25-$50 per paycheck into a dedicated account beats a bigger number that never actually happens.
- **Emergency fund funded, working toward a goal** (a house down payment, a car, a vacation)? Work backward from the goal amount and target date to get a per-paycheck number.
- **Both handled, saving generally for the future?** This is where a flat percentage -- 10%, 15%, 20% -- actually makes sense, because there's no specific deadline to hit.

## The math is simpler than it looks

Take your amount needed and divide it by paychecks remaining, not months remaining. If you're paid biweekly and have 10 months until a goal, that's roughly 21-22 paychecks, not 10 -- dividing by the smaller number (months) overstates how much each paycheck actually needs to cover.

**Example:** $2,400 goal, 6 months away, paid biweekly (about 13 paychecks in that window):

- Wrong way: $2,400 / 6 months = $400/month sounds fine, but doesn't tell you what to move *per paycheck*
- Right way: $2,400 / 13 paychecks = **about $185 per paycheck**

That per-paycheck number is what you can actually automate.

## Why "per paycheck" beats "per month"

A monthly savings target quietly assumes every month is the same, and for most pay schedules it isn't -- biweekly and weekly earners get extra paychecks in some months (see the biweekly and weekly paycheck budgeting posts), and a monthly target either ignores those extra checks or double-counts them. Setting the target per paycheck sidesteps the whole problem: the same amount moves every time you get paid, extra-paycheck months just mean extra progress.

## Automate it before you can spend it

The number matters less than whether it actually happens. Savings that depend on "whatever's left over" after spending tend to be whatever's left over, which is often close to zero. Savings that move automatically the moment a paycheck lands happen regardless of how the rest of the month goes.

Start smaller than feels meaningful if that's what it takes to make it automatic. $25 a paycheck that actually happens every time beats $200 a paycheck that only happens when things feel comfortable.

Paycheck Planner calculates your per-paycheck number against your real goal and real pay schedule, and tracks it automatically as your bills and income change -- so the number stays right instead of going stale the moment something shifts.`,
  },
  {
    slug: "weekly-paycheck-budget",
    title: "Weekly Paycheck Budget: How to Budget When You're Paid Every Week",
    category: "Paychecks",
    relatedCalculator: "monthly-budget",
    excerpt:
      "Getting paid weekly means 4 paychecks most months -- but not every month. Here's how to build a budget that doesn't break in the 5-paycheck months.",
    publishedAt: "2027-03-22",
    content: `Weekly pay feels like it should be the easiest schedule to budget -- same amount, every week, like clockwork. The catch: 52 weeks doesn't divide evenly into 12 months. Most months get 4 paychecks. A handful get 5. If your budget assumes every month looks the same, one of those two situations is going to throw it off.

## The math nobody explains

52 paychecks a year, 12 months, 52 / 12 = 4.33. That fraction is the whole story: most months land 4 Fridays (or whichever day you're paid), but 4 times a year -- depending on where your pay day falls on the calendar -- a month stretches to 5 paychecks instead of 4.

This is the same underlying mismatch biweekly earners deal with (26 pay periods don't divide evenly into 12 months either, producing two 3-paycheck months a year), just more frequent because the pay cycle is shorter.

## Budget off the 4-paycheck month, not an average

Build your fixed monthly bills -- rent, utilities, insurance, minimum debt payments -- against **4 paychecks**, not an average of 4.33. That's the number that has to hold up every single month, because it's the floor every month actually meets.

**Example:** you're paid $650 every Friday.

- 4-paycheck month: $2,600 -- this is your real monthly floor
- 5-paycheck month: $3,250 -- this happens about 4 times a year

Every fixed bill needs to fit inside $2,600. The extra $650 in a 5-paycheck month is real, genuine surplus -- not money your baseline budget was already counting on.

## What to do with the 5th paycheck

Because it's fully predictable once you know your pattern, a 5-paycheck month is one of the easiest wins in a weekly budget. In rough priority order:

1. **Emergency fund**, if it isn't fully funded yet.
2. **Extra principal payment** on whichever debt you're targeting (snowball or avalanche).
3. **Pre-fund a known upcoming expense** -- an annual premium, a holiday season, a car registration.

The mistake is spending it like a normal week just because it landed in the account the same way every other paycheck does.

## Finding your own 5-paycheck months

Pull up a calendar and count Fridays (or your actual pay day) per month for the next year -- any month with 5 is a 5-paycheck month, and the pattern repeats annually unless your pay day changes. It's fixed and knowable well in advance, not something that catches you by surprise if you check once.

Paycheck Planner projects your actual weekly pay dates forward and flags which months are 4-paycheck and which are 5-paycheck automatically, so you know which months are the floor and which ones have real breathing room -- before they arrive.`,
  },
  {
    slug: "whats-new-paycheck-planner-december-2026",
    pitch: "none",
    title: "What's New in Paycheck Planner: December 2026 Update",
    category: "Paychecks",
    relatedCalculator: "paycheck",
    excerpt:
      "Your payday reminder now tells you what the paycheck has to cover, you get a heads-up five days before a paycheck comes up short, and a new Sunday summary puts your whole plan in one email.",
    publishedAt: "2026-12-01",
    content: `Paycheck Planner has always been built around one question: what does this paycheck have to cover before the next one arrives? This update pushes that answer out to you, so you don't have to open the app to find out something is about to go wrong. Here is everything that changed, and how to turn on the parts you want.

## Your payday reminder now says what the paycheck covers

The payday reminder used to tell you how much was landing. Now it tells you what that money has to do. The email and the push notification both show:

- **What is due before your next paycheck** -- every bill and debt payment between this payday and the next one
- **What is projected safe to spend** once the paycheck lands, after all of that is covered

A typical push reads like this: "$2,450 landing. $985 due before Dec 18, about $1,465 projected safe to spend." If the paycheck can't cover everything due before the next one, the reminder says so, and by how much.

The reminder arrives one day before payday by default. You can change that in your notification settings.

## A heads-up five days before a paycheck comes up short

This is the change we are most excited about. Five days before a paycheck that is projected to come up short -- where the bills and payments due before your next payday add up to more than you will have -- Paycheck Planner sends you a warning with:

- how much is due before the next paycheck
- how much you are projected to be short
- a link straight to Paycheck Shield to see what that paycheck has to cover

Five days is enough time to actually do something: move a due date, set money aside now, or skip an extra debt payment this cycle. Finding out after a payment bounces is not.

If you split bills across more than one checking account, the warning looks at each account on its own, so extra room in one account can never hide a shortfall in another.

## A weekly summary, every Sunday morning

The "Weekly summary" switch in your notification settings now does exactly what it says. Every Sunday at 8:30 AM Central you get one email with:

- **Safe to Spend** -- what you can spend before your next paycheck, and what is due before it
- **Everything due in the next 7 days**, in date order, with the total
- **Your Paycheck Shield score**, and the next paycheck to keep an eye on if one looks tight
- **Your debts** -- total owed and monthly minimums, plus your projected debt-free date on the Accelerate and Autopilot plans
- **Your savings goals** -- how much is saved toward each one

The first one goes out Sunday, December 6.

## Debt milestones you'll actually notice

Paying down debt is slow, so the moments that matter should not slip by. You now get a push notification when you:

- pay a debt down by **half**
- pay a debt **all the way off**
- become **completely debt-free**

These come under the "Milestones (push)" switch, the same one that already covered your savings goal milestones.

## A smarter AI Money Assistant

On the Accelerate plan, the AI Money Assistant now sees more of your plan, and is more careful about how it talks about your numbers:

- **"How safe is my plan?"** It answers from Paycheck Shield: your score, which surprises your paychecks could and could not absorb, and the next paycheck at risk.
- **"Why did my numbers change?"** It answers from Plan Drift, naming the biggest change since your last payday.
- **Entered vs. projected.** Every number it gives is labeled as either what you entered or what the app projects. It will never call a projection a confirmed bank balance.

The AI Insight on your dashboard reads the same information now, too. Instead of only suggesting which debt to pay first, it leads with whatever matters most right now: a payment that will come up short before payday, then a paycheck at risk, then a change to your plan, and only then your debt strategy.

## Plan Drift: more accurate

Plan Drift compares the plan you started a pay period with against where it stands today. It was sometimes showing changes that never happened -- a quarterly bill or a bill you had already marked paid could look like "drift." It now compares the two using exactly the same information, so the only changes it reports are real ones.

## See how it all works

There is a new [How it works](/how-it-works) page that walks through the three steps to get set up, then runs one example household through the same calculations the app uses on your numbers -- where each paycheck goes, Safe to Spend, Paycheck Shield and the debt-free date.

The [Features](/features) page and the [Pricing](/pricing) page now list exactly the same features, each labeled with the plan that includes it. Safe to Spend, Paycheck Shield and Plan Drift are all on the Free plan.

## How to turn these on

Open **Account** in the app and scroll to **Notifications**:

1. **Payday reminders (email)** and **Payday reminders (push)** -- the payday briefing, plus the five-day short-paycheck warning
2. **Weekly summary (email)** -- the Sunday summary
3. **Milestones (push)** -- savings and debt milestones

Every number in these messages is projected from the paychecks, bills, debts and balances you have entered. The more up to date your checking balance is, the sharper they get.

As always, if something looks off, use the feedback button in the app. We read every message.`,
  },
  {
    slug: "2027-tax-brackets-paycheck-change",
    title: "2027 Tax Brackets: How Much Will Your Paycheck Change in January?",
    category: "Paychecks",
    relatedCalculator: "paycheck",
    excerpt:
      "The IRS has released the 2027 tax brackets. For most single filers, take-home pay goes up by a few dollars per paycheck -- and above about $185,000 it can actually go down. Here are the real numbers by salary.",
    publishedAt: "2026-12-01",
    content: `The IRS released its 2027 inflation adjustments on November 5, and the headlines are all about higher brackets and a bigger standard deduction. Both are true. But if you're wondering what it does to the paycheck that lands in January, the honest answer for most people is: a few dollars.

Below are the new brackets, the change in take-home pay at common salaries, the one group whose pay goes *down*, and the things that will move your January paycheck far more than the brackets will.

## The 2027 federal tax brackets

The rates are the same seven as 2026 -- 10% through 37%. What moved are the income thresholds, which rise with inflation so a cost-of-living raise doesn't push you into a higher bracket.

| Rate | Single, 2026 | Single, 2027 | Married filing jointly, 2027 |
|---|---|---|---|
| 10% | up to $12,400 | up to $12,800 | up to $25,600 |
| 12% | to $50,400 | to $52,025 | to $104,050 |
| 22% | to $105,700 | to $109,125 | to $218,250 |
| 24% | to $201,775 | to $208,325 | to $416,650 |
| 32% | to $256,225 | to $264,550 | to $529,100 |
| 35% | to $640,600 | to $661,375 | to $793,650 |
| 37% | above $640,600 | above $661,375 | above $793,650 |

These are brackets on *taxable* income -- what's left after the standard deduction.

## The standard deduction goes up too

- **Single:** $16,600, up from $16,100
- **Married filing jointly:** $33,200, up from $32,200
- **Head of household:** $24,925, up from $24,150

The Child Tax Credit also rises to $2,300 per child for 2027, up $100. That one shows up when you file, not in each paycheck.

## How much more you'll take home, by salary

Here's the change in yearly take-home pay going from 2026 to 2027 at the same salary, for a single filer taking the standard deduction. It includes federal income tax, Social Security and Medicare. State tax and benefit deductions are left out, since they vary by person.

| Salary | Change per year | Per biweekly paycheck |
|---|---|---|
| $30,000 to $60,000 | +$68 | +$2.62 |
| $75,000 to $100,000 | +$280 | +$10.77 |
| $125,000 | +$344 | +$13.23 |
| $150,000 | +$359 | +$13.81 |
| $200,000 | -$125 | -$4.81 |

That's it. For someone earning $50,000, the 2027 adjustments are worth about $5.67 a month. The brackets moved to keep up with prices, so this is mostly about not falling behind rather than getting ahead.

Want the full picture at your income -- take-home per paycheck, your bracket, rent you can afford and a 50/30/20 budget? See the [budget by salary](/budget-by-salary) pages, from [$30,000](/budget-on-30000-salary) and [$50,000](/budget-on-50000-salary) to [$100,000](/budget-on-100000-salary) and [$150,000](/budget-on-150000-salary). They switch to the 2027 figures automatically on January 1.

## Why some high earners take home less in 2027

Social Security tax (6.2%) only applies up to a yearly wage cap. That cap rises from **$184,500 in 2026 to $192,300 in 2027**. If you earn above $184,500, up to $7,800 more of your pay is subject to Social Security tax -- as much as $483.60 more for the year.

At $200,000, that extra Social Security tax is larger than the federal income tax savings from the new brackets, so take-home pay drops by about $125 for the year. Most of it shows up late in the year, after you would have crossed the 2026 cap.

## When you'll see the change

The new withholding usually shows up on your first paycheck dated in 2027, once your employer's payroll system loads the IRS withholding tables for the new year. Compare your first January pay stub with your last December stub. The difference should be small -- if it's large, something else changed.

## What will actually change your January paycheck more

The bracket adjustment is the smallest change most people will see in January. These are usually bigger:

1. **A raise.** A 3% raise on $60,000 is $1,800 a year. In the 12% bracket, you keep about $1,446 of it before state tax -- more than 20 times the bracket adjustment.
2. **New benefit elections.** Open enrollment changes to health premiums, an HSA, or your 401(k) percentage take effect in January. Raising a 401(k) contribution by 1% on $60,000 lowers take-home by less than $600 a year, because it also lowers your income tax.
3. **State tax changes.** Many states adjust their own brackets and rates for the new year.
4. **Your W-4.** If you got married, had a child or started a second job in 2026, an updated W-4 can change withholding far more than the brackets do.

## A five-minute January checklist

- **Compare stubs.** Put your last 2026 pay stub next to your first 2027 stub and find every line that changed.
- **Update your budget.** Rebuild your paycheck budget from the new net pay, not last year's.
- **Give the difference a job.** Even $10 a paycheck is $260 a year -- decide now whether it goes to savings or debt, before it disappears into everyday spending.
- **Count your paychecks.** If you're paid every two weeks, check which months of 2027 have three paydays with the [biweekly budget calculator](/calculators/biweekly-budget).

For a step-by-step guide to rebuilding your budget after any pay change, see [What to do when your pay changes](/university/paychecks/what-to-do-when-your-pay-changes) in Paycheck Planner University. To estimate your own January take-home pay, use the free [paycheck calculator](/calculators/paycheck).

*Figures assume a single filer taking the standard deduction with no other income, credits or pre-tax deductions, and do not include state or local tax. Tax figures are from IRS Rev. Proc. 2025-32 (2026) and Rev. Proc. 2026-35 (2027); Social Security wage bases are from the Social Security Administration. This is general information, not tax advice.*`,
  },
  // Dec 2 2026. Search-intent companion to the free Safe to Spend calculator
  // (/calculators/safe-to-spend). The worked example is pinned by
  // lib/__tests__/publicSafeToSpend.test.ts (Test 7) -- change both together.
  {
    slug: "how-much-can-i-spend-before-payday",
    title: "How Much Can I Spend Before Payday? A Simple Way to Know",
    category: "Budgeting",
    relatedCalculator: "safe-to-spend",
    excerpt:
      "Your bank balance isn't what you can spend -- part of it is already promised to bills. Here's how to find the real number, with a worked example and the one day that decides it.",
    publishedAt: "2026-12-03",
    content: `You check your bank app and see $2,000. Can you spend $300 this weekend? Maybe. It depends on what has to come out of that $2,000 before your next paycheck lands -- and on one specific day most people never think about.

Here's how to find the number you can actually spend, why the two usual shortcuts get it wrong, and a worked example you can copy.

## Your balance isn't your spending money

Some of the money in checking is already spoken for. Rent, the car payment, the phone bill, card minimums -- if any of them come out before your next paycheck, that money isn't really yours to spend, even though it's sitting in the account today.

What you can safely spend is what's left after every bill that hits before more money arrives. The tricky part is that bills and paychecks don't land in a neat order.

## The two shortcuts, and why both miss

Most people use one of two rules of thumb.

**Shortcut 1: balance minus the bills due before payday.** Subtract whatever is due between now and your next paycheck, and spend the rest. This is close, but it ignores bills that land *just after* payday that your next paycheck can't fully cover on its own -- like rent due a few days later.

**Shortcut 2: balance minus every bill this month.** Subtract the whole month's bills from today's balance. This feels responsible, but it counts a month of bills against zero income. The paycheck coming Friday is real money, and leaving it out makes your situation look far worse than it is.

One is too optimistic and the other is too pessimistic. The real answer is in between, and it comes from looking at a calendar instead of a total.

## Find your tightest day

Put everything on a calendar for the next few weeks:

1. **Start with today's balance.** Use the available balance your bank shows right now.
2. **Add each paycheck on the day it lands.**
3. **Subtract each bill on the day it's due.** Include minimum payments on cards and loans -- they come out of checking just like rent.
4. **Track the running balance day by day.**
5. **Find the lowest point.** That low point is your tightest day, and the balance on that day is what's safe to spend today.

Why the lowest point? Whatever you spend today comes out of every day after it. If you spend more than the balance on your tightest day, the bill on that day won't clear. Spend that much or less, and every bill still gets paid on time.

One rule for ties: if a bill and a paycheck land on the same day, count the bill first. You can't be sure the deposit posts before the payment, so assuming the bill goes first can only ever make the number safer.

## A worked example

Say it's January 20, and here's the situation:

- **Checking balance:** $2,000
- **Paycheck:** $1,650 every two weeks, next one on January 26
- **Phone:** $80 on the 25th
- **Car payment:** $350 on the 28th
- **Rent:** $1,400 on the 1st

Walk the calendar:

| Date | What happens | Balance |
|---|---|---|
| Jan 20 | Today | $2,000 |
| Jan 25 | Phone -$80 | $1,920 |
| Jan 26 | Paycheck +$1,650 | $3,570 |
| Jan 28 | Car payment -$350 | $3,220 |
| Feb 1 | Rent -$1,400 | **$1,820** |
| Feb 9 | Paycheck +$1,650 | $3,470 |

The lowest point is **$1,820 on February 1**, the day rent comes out. That's what's safe to spend today.

Now compare the shortcuts:

- **Balance minus bills before payday:** $2,000 - $80 = **$1,920**. Spend that, and on February 1 you're $100 short on rent.
- **Balance minus the whole month:** $2,000 - $80 - $350 - $1,400 = **$170**. Spend only that, and you're leaving $1,650 on the table for no reason.

The calendar answer, $1,820, is the only one that's both safe and honest. It also checks out: $2,000 + $1,650 of pay - $1,830 of bills through February 1 = $1,820.

## Let the calculator do the walking

Doing this by hand once is worth it -- you'll never look at your balance the same way. Doing it every week gets old fast.

The free [Safe to Spend calculator](/calculators/safe-to-spend) does exactly this: enter your balance, your paycheck, your next payday and your bills, and it walks the next two months, finds your tightest day and shows a breakdown that adds up to the answer. No signup, and nothing you type is saved.

## If the number comes out negative

A negative answer doesn't mean the whole month is broken. It means one day is short, and it tells you exactly how short and when. A few ways to close the gap:

- **Move a due date.** Many lenders and utilities will move a due date to a few days after payday if you ask. One call can fix a recurring short day for good.
- **Pay one bill early.** If a bill lands right before payday every month, paying it from the previous paycheck can smooth the gap.
- **Hold off on extra payments.** Paying extra on a card is great -- but not if it leaves rent short. Pay extra after your tightest day has passed.
- **Cut spending only until the tightest day.** You don't have to tighten up all month, just until the low point is behind you.

## The habit that makes it stick

Your safe-to-spend number changes every time a paycheck lands or a bill clears, so the best time to check it is right after payday -- before the new money starts to feel like extra money.

If you'd rather not redo the math each time, [Paycheck Planner](/signup) keeps your Safe to Spend number current as bills and paychecks come in, and it's included on the free plan. For the bigger picture on budgeting around your pay schedule, see [why paycheck-based budgeting works](/university/budgeting/why-paycheck-based-budgeting-works) and [building your first paycheck budget](/university/budgeting/building-your-first-paycheck-budget) in Paycheck Planner University, or read [how to budget a biweekly paycheck around monthly bills](/blog/budgeting-biweekly-paycheck-monthly-bills).

*This is general information to help you plan, not financial advice. Bank processing times vary, so leave yourself a small cushion if your account has little room to spare.*`,
  },
  {
    slug: "paycheck-planner-iphone-app-store",
    pitch: "none",
    title: "Paycheck Planner Is Now on iPhone: Download It From the App Store",
    category: "Paychecks",
    relatedCalculator: "paycheck",
    showAppCard: true,
    excerpt:
      "The Paycheck Planner app is live on the App Store for iPhone and iPad, alongside Google Play. Scan one code and it opens the right store for your phone.",
    publishedAt: "2026-12-24",
    content: `Paycheck Planner is now on the App Store. If you have an iPhone or an iPad, you can install the app today. It has been on Google Play since July, so the app is now available on both.

## How to get it

**From a computer:** scan the code at the bottom of this page with your phone's camera. The same code works for both kinds of phone -- an iPhone opens the App Store, an Android phone opens Google Play.

**From your phone:** tap one of these.

- [Download on the App Store](/app?s=blog-post&store=ios) (iPhone and iPad)
- [Get it on Google Play](/app?s=blog-post&store=play) (Android)

Or search the store for **Paycheck Planner: Debt & Bills**. That is the name on the listing in both stores.

## What you need

- An iPhone or iPad running iOS 15 or later
- The app is free to download, and the Free plan does not need a card

## One account, every device

Sign in with the same account you use on the web and everything is already there: your paychecks, bills, debts and balances. Change something on your phone and it shows up on your computer, and the other way around.

New to Paycheck Planner? You can create your account in the app.

## What is in the app

The app is the full planner, not a cut-down version:

- **Safe to Spend** -- what you can spend today without shorting a bill before payday
- **Paycheck Shield** -- which paycheck could come up short, while there is still time to fix it
- **Plan Drift** -- what changed in your plan since your last payday
- **Bills and debts** mapped to each paycheck, with your payoff plan
- **Push notifications** for payday, a short paycheck five days out, and debt milestones

Safe to Spend, Paycheck Shield and Plan Drift are all on the Free plan. The [Pricing](/pricing) page lists what each plan includes.

## Upgrading on iPhone

If you upgrade inside the iPhone app, the subscription goes through your Apple ID, and you manage or cancel it in your App Store subscriptions. A plan you already bought on the web carries over when you sign in -- you do not need to buy it again.

## Tell us what you think

If something looks off on your phone, use the feedback button in the app. We read every message. And if the app is useful to you, a rating in the App Store helps other people find it.`,
  },
]

export function getAllPosts(): BlogPost[] {
  const now = new Date()
  return [...POSTS]
    .filter((p) => new Date(p.publishedAt + "T00:00:00") <= now)
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  // Uses the same date filter as getAllPosts, so a queued post's URL isn't
  // reachable early even if someone guesses the slug -- consistent behavior
  // everywhere instead of "hidden from the list but the page still works."
  return getAllPosts().find((p) => p.slug === slug)
}
