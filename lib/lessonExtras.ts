// lib/lessonExtras.ts
//
// Dec 1 2026. Search Console listed most University lessons as "Crawled -
// currently not indexed". Each lesson was 150-190 words, short enough to
// read as thin. This adds, per lesson, three key takeaways, a worked example
// with real numbers, and two FAQs (also emitted as FAQPage structured data).
// Rendered by app/university/[course]/[lesson]/page.tsx under the lesson
// text. Keyed by "course/lesson" (both slugs, joined by a slash).
//
// Every example is plain arithmetic you can check by hand; keep it that way.

export type LessonExtra = {
  takeaways: string[]
  example: { title: string; body: string }
  faqs: { q: string; a: string }[]
}

export const LESSON_EXTRAS: Record<string, LessonExtra> = {
  // ---------------- Budgeting ----------------
  "budgeting/why-paycheck-based-budgeting-works": {
    takeaways: [
      "A budget can balance for the month and still come up short on a single payday.",
      "The useful question is: does this paycheck cover everything due before the next one?",
      "Finding a shortfall days ahead turns an overdraft into a decision.",
    ],
    example: {
      title: "One month, two very different paychecks",
      body: "You take home $1,400 on the 1st and the 15th -- $2,800 for the month -- and your bills total $2,650, so the month looks fine. But rent ($1,250), the car payment ($320) and insurance ($140) are all due between the 1st and the 14th: $1,710 against a $1,400 paycheck. The first paycheck is $310 short even though the month has $150 to spare. A paycheck budget shows that on the 1st; a monthly budget shows it as an overdraft fee.",
    },
    faqs: [
      {
        q: "Is paycheck budgeting different from a monthly budget?",
        a: "It uses the same income and bills, but it groups bills by the paycheck that has to pay them instead of by month. That catches timing gaps a monthly total hides.",
      },
      {
        q: "Does paycheck budgeting work with weekly or twice-monthly pay?",
        a: "Yes. The question is the same for any schedule: does this paycheck cover what's due before the next one arrives?",
      },
    ],
  },
  "budgeting/needs-vs-wants-the-real-breakdown": {
    takeaways: [
      "A need keeps you housed, fed, insured, employed and current on debts you already owe.",
      "Wants aren't the enemy; unplanned wants are.",
      "Minimum debt payments are needs; anything extra toward debt is a choice.",
    ],
    example: {
      title: "Sorting a real month",
      body: "Take $3,200 of spending: rent $1,200, groceries $450, utilities $180, car payment $300, gas $140, minimum card payments $110, streaming $45, dining out $260, gym $40, phone upgrade $35 and shopping $440. Needs add up to $2,380 (74%) and wants to $820 (26%). Seeing $820 in wants doesn't mean cutting all of it -- it means you can decide, for example, to move $200 of dining and shopping to an extra card payment.",
    },
    faqs: [
      {
        q: "Is a phone bill a need or a want?",
        a: "A basic plan you need for work and daily life is a need. Extra lines, upgrades or premium data you could drop are wants.",
      },
      {
        q: "Should my budget have zero wants?",
        a: "No. A budget with no room for wants rarely lasts. Plan a set amount for them so the spending is a choice, not a surprise.",
      },
    ],
  },
  "budgeting/building-your-first-paycheck-budget": {
    takeaways: [
      "Start with the take-home pay on one specific paycheck, not your salary.",
      "List only the bills due before the next payday.",
      "Repeat it for the next paycheck -- pay periods are rarely identical.",
    ],
    example: {
      title: "A 15-minute paycheck budget",
      body: "Paycheck on the 1st: $1,650 take-home. Bills due before the 15th: rent $1,100, phone $65, car insurance $120 -- $1,285 total. That leaves $365 for groceries, gas and everything else for two weeks, or about $26 a day. The paycheck on the 15th has only utilities ($150) and a card minimum ($60) due before the 1st, leaving $1,440. Seeing both side by side shows you can move $200 of grocery money from the second paycheck to the first.",
    },
    faqs: [
      {
        q: "What if what's left is negative?",
        a: "You've found a problem before it happens. Move a bill's due date, shift spending from a lighter paycheck, or use a small buffer -- see the lesson on paychecks that fall short.",
      },
      {
        q: "Do I need software to budget by paycheck?",
        a: "No. A notebook or spreadsheet works. An app helps by keeping the bill-to-paycheck mapping updated when dates and amounts change.",
      },
    ],
  },
  "budgeting/mapping-bills-to-paychecks": {
    takeaways: [
      "Give every bill a specific paycheck that pays it, with a few days of room.",
      "Paid every two weeks? Two months a year have a third paycheck -- plan for it.",
      "A due date in the wrong spot can often be moved just by asking.",
    ],
    example: {
      title: "Mapping a biweekly month",
      body: "Paydays fall on the 5th and 19th. Rent ($1,200, due the 1st) gets the paycheck on the 19th of the month before, since the 5th is too late. Car ($310, due the 10th) and phone ($70, due the 12th) go to the 5th. Utilities ($160, due the 22nd) and the card minimum ($75, due the 25th) go to the 19th. The 5th carries $380 in bills and the 19th carries $1,435, so groceries and gas lean on the 5th's paycheck.",
    },
    faqs: [
      {
        q: "Can I change a bill's due date?",
        a: "Often, yes. Many credit card companies, utilities and lenders let you choose a due date by phone or online. Ask for one a few days after the payday that covers it.",
      },
      {
        q: "What should I do with a third paycheck month?",
        a: "Don't build bills around it. Decide ahead of time where it goes -- savings, extra debt payments or irregular costs.",
      },
    ],
  },
  "budgeting/adjusting-when-a-paycheck-falls-short": {
    takeaways: [
      "Decide your order of priorities before a short paycheck happens.",
      "Housing, utilities and anything that keeps you working come first, then minimum debt payments.",
      "A $300-$500 buffer turns a short paycheck into a quick refill.",
    ],
    example: {
      title: "Covering a $240 gap",
      body: "This paycheck is $1,500 and $1,740 is assigned to it. Rent and utilities ($1,350) are covered first, then the card minimum ($90). That leaves $60 against $300 of planned spending. Pausing two subscriptions ($30) and cutting dining out for two weeks ($110) closes $140 of the gap; the last $100 comes from the buffer, which you refill from the next paycheck. No skipped bill, no new card balance.",
    },
    faqs: [
      {
        q: "Which bills should I pay first when money is short?",
        a: "Housing, utilities, and anything that keeps you working, like transportation, come first. Minimum debt payments come next, because missing them adds fees and credit damage.",
      },
      {
        q: "Is a buffer the same as an emergency fund?",
        a: "No. A buffer is small and covers routine timing gaps. An emergency fund covers bigger, rarer events like job loss or a major repair.",
      },
    ],
  },

  // ---------------- Paychecks ----------------
  "paychecks/what-actually-comes-out-of-your-paycheck": {
    takeaways: [
      "Income tax withholding is usually the biggest deduction, set by your W-4 and income.",
      "Social Security (6.2%) and Medicare (1.45%) are a fixed 7.65% on most pay.",
      "Benefit deductions -- health insurance, 401(k), HSA -- are the ones you choose.",
    ],
    example: {
      title: "Where a $2,000 paycheck goes",
      body: "On $2,000 of gross pay: a 5% 401(k) takes $100 and pre-tax health insurance $85, both before income tax. Social Security and Medicare take about $146 (7.65% of $1,915 -- pre-tax health premiums lower this base, the 401(k) doesn't). Federal withholding of about $160 and state withholding of about $70 bring total deductions to about $561. Take-home: about $1,439, roughly 72% of gross.",
    },
    faqs: [
      {
        q: "Why didn't my take-home pay go up as much as my raise?",
        a: "Every added dollar is taxed at your highest rate plus 7.65% payroll tax, and percentage-based deductions like a 401(k) grow with your pay too.",
      },
      {
        q: "Can I opt out of Social Security and Medicare?",
        a: "Almost never. Most workers pay them on every paycheck; Social Security stops only on wages above the yearly cap ($184,500 in 2026).",
      },
    ],
  },
  "paychecks/gross-pay-vs-net-pay-the-number-that-matters": {
    takeaways: [
      "Gross pay is what you earn; net pay is what reaches your account.",
      "Net pay is typically 70% to 85% of gross.",
      "Budgets built on gross pay overspend from day one.",
    ],
    example: {
      title: "$55,000 a year, two ways",
      body: "Gross: $55,000 / 12 = $4,583 a month. Net: after federal tax, Social Security, Medicare, state tax, health insurance and a 5% 401(k), many people take home about $3,400 a month. A budget built on $4,583 has a $1,183 hole before you spend a dollar. Build it on $3,400 instead.",
    },
    faqs: [
      {
        q: "How do I find my net pay?",
        a: "It's the net pay line on your pay stub, and it should match your bank deposit. Use that number, per paycheck, for budgeting.",
      },
      {
        q: "Why do lenders ask for gross income?",
        a: "Lenders compare debt to gross income because it's consistent across people. Your own budget should still use net pay.",
      },
    ],
  },
  "paychecks/reading-your-pay-stub-without-getting-lost": {
    takeaways: [
      "Almost every stub has four parts: earnings, taxes, deductions and net pay.",
      "Check that net pay matches your deposit, especially after a job or benefits change.",
      "Year-to-date totals help with tax planning and withholding checks.",
    ],
    example: {
      title: "Checking a stub in two minutes",
      body: "Earnings: $2,300 gross. Taxes: federal $190, state $85, Social Security $142.60, Medicare $33.35. Deductions: 401(k) $115, health $90. Add the six lines: $655.95. $2,300 - $655.95 = $1,644.05 -- that should be the deposit. If the bank shows $1,594.05, something $50 is missing; check for a deduction you didn't sign up for.",
    },
    faqs: [
      {
        q: "What does YTD mean on a pay stub?",
        a: "Year to date: the running total since January 1 for each line -- earnings, each tax and each deduction.",
      },
      {
        q: "What should I do if my pay stub looks wrong?",
        a: "Report it to payroll or HR with the stub and your bank deposit. Payroll errors don't fix themselves.",
      },
    ],
  },
  "paychecks/automating-bills-and-savings-around-your-pay-schedule": {
    takeaways: [
      "Schedule autopay a day or two after the paycheck meant to cover it.",
      "Move savings automatically on payday, before you can spend it.",
      "Check automations around holidays and weekends, when pay dates shift.",
    ],
    example: {
      title: "A biweekly autopay setup",
      body: "Paid Fridays every two weeks. Savings: $75 moves on each payday, so $1,950 a year without thinking about it. Rent autopay: the 1st, covered by the paycheck from the Friday before. Card autopay: the 20th, covered by the mid-month payday. If the 1st falls on a Saturday and payday moves to Monday, the rent draft would land two days before the money -- move it to the 3rd or keep a buffer.",
    },
    faqs: [
      {
        q: "Should I set autopay for the full balance or the minimum?",
        a: "Autopay the minimum at least, so you never miss a payment. Pay the full statement balance whenever you can to avoid interest.",
      },
      {
        q: "What if my payday changes?",
        a: "Update every automatic transfer and autopay the same week. Old automations running on old dates are a common cause of overdrafts.",
      },
    ],
  },
  "paychecks/what-to-do-when-your-pay-changes": {
    takeaways: [
      "Rebuild your paycheck budget from the first real stub at the new pay.",
      "Decide where a raise goes before it disappears into everyday spending.",
      "With variable pay, budget from your lowest realistic paycheck.",
    ],
    example: {
      title: "A $4,000 raise",
      body: "Going from $60,000 to $64,000 adds $4,000 a year in gross pay. In the 12% federal bracket plus 7.65% payroll tax, about $3,214 of it reaches you, or about $268 a month before state tax. Assign it on purpose: $150 to the 401(k), $80 to an extra card payment and $38 to everyday spending. Then update the automatic transfers so the plan actually runs.",
    },
    faqs: [
      {
        q: "How much of a raise do I actually keep?",
        a: "Roughly 100% minus your federal bracket minus 7.65% payroll tax, minus any state tax. At the 12% bracket that's about 80 cents per dollar before state tax.",
      },
      {
        q: "How should I budget with hourly or commission pay?",
        a: "Use your lowest normal paycheck from the last few months as the base, and send anything above it to savings or debt.",
      },
    ],
  },

  // ---------------- Debt ----------------
  "debt/why-minimum-payments-keep-you-in-debt-longer": {
    takeaways: [
      "Minimums are usually 1% to 3% of the balance, so they shrink as you pay.",
      "A shrinking payment stretches payoff out for years.",
      "A fixed extra amount every month breaks the cycle.",
    ],
    example: {
      title: "$5,000 at 22% APR",
      body: "First month's interest is about $92 ($5,000 x 22% / 12). A 2% minimum is $100, so only $8 goes to the balance. Paying a fixed $200 a month instead pays it off in about 34 months with roughly $1,750 in interest. Paying only the shrinking minimum takes decades.",
    },
    faqs: [
      {
        q: "Does paying only the minimum hurt my credit?",
        a: "Paying on time helps your payment history. But a large balance keeps utilization high, which can hold your score down.",
      },
      {
        q: "How much over the minimum should I pay?",
        a: "Any fixed amount you can keep up every month. Even $25 to $50 extra makes a real difference, because it doesn't shrink as the balance falls.",
      },
    ],
  },
  "debt/debt-snowball-vs-debt-avalanche": {
    takeaways: [
      "Avalanche: highest interest rate first, lowest total interest.",
      "Snowball: smallest balance first, fastest first payoff.",
      "The best plan is the one you'll keep going.",
    ],
    example: {
      title: "Two debts, $300 a month extra",
      body: "Card A: $1,200 at 18% (minimum $36). Card B: $6,000 at 27% (minimum $180). Avalanche puts the extra $300 on Card B, the higher rate. Snowball puts it on Card A, which is gone in about 4 months -- a quick win -- and then rolls that payment into Card B. Both plans finish in about 17 months; avalanche costs about $130 less in interest.",
    },
    faqs: [
      {
        q: "Which is faster, snowball or avalanche?",
        a: "Total time is usually close. Avalanche costs less interest; snowball pays off your first debt sooner.",
      },
      {
        q: "Can I switch methods partway?",
        a: "Yes. Many people start with snowball for a quick win and switch to avalanche once the small debts are gone.",
      },
    ],
  },
  "debt/calculating-your-real-debt-free-date": {
    takeaways: [
      "A debt-free date turns a vague goal into a deadline.",
      "Balance, rate and payment decide the date; change one and it moves.",
      "Recheck the date when you get a windfall or miss a payment.",
    ],
    example: {
      title: "How $100 moves the date",
      body: "$8,000 at 20% APR with a $250 payment takes about 47 months, with roughly $3,530 in interest. Raise the payment to $350 and it takes about 30 months with about $2,160 in interest -- 17 months sooner and about $1,370 cheaper.",
    },
    faqs: [
      {
        q: "How do I calculate my debt-free date?",
        a: "For each debt you need the balance, interest rate and monthly payment. A debt payoff calculator works month by month to find the payoff date and total interest.",
      },
      {
        q: "Should a tax refund go to debt?",
        a: "If you have high-interest debt and a starter emergency fund, a refund sent to debt usually moves the date the most.",
      },
    ],
  },
  "debt/finding-extra-money-for-principal": {
    takeaways: [
      "A small monthly amount beats waiting for a big one-time payment.",
      "Look first at unused subscriptions and wants you're willing to trim.",
      "Decide in advance how much of each windfall goes to debt.",
    ],
    example: {
      title: "$75 now vs. $900 later",
      body: "On $4,000 at 24% with a $150 payment, adding $75 a month starting today saves more interest than a single $900 payment a year from now -- the $75 starts cutting interest immediately and keeps doing it every month. Two unused subscriptions ($30) and one less dinner out a month ($45) cover the $75.",
    },
    faqs: [
      {
        q: "Where can I find extra money for debt?",
        a: "Unused subscriptions, a trimmed want category, part of a raise, and windfalls like tax refunds, bonuses or a third paycheck.",
      },
      {
        q: "Should extra payments go to principal?",
        a: "On credit cards, any amount over the minimum reduces the balance. On installment loans, ask the lender to apply extra payments to principal.",
      },
    ],
  },
  "debt/staying-out-of-debt-once-youre-out": {
    takeaways: [
      "No cushion and no plan for irregular costs cause most new debt.",
      "An emergency fund plus sinking funds stop the cycle.",
      "Keep a card open and lightly used to protect your credit history.",
    ],
    example: {
      title: "Planning the irregular costs",
      body: "Car maintenance ($900 a year), the yearly insurance premium ($720) and holidays ($1,200) add up to $2,820 a year. Set aside $235 a month ($2,820 / 12) in a separate account, and each of these costs becomes a planned withdrawal instead of a new card balance.",
    },
    faqs: [
      {
        q: "Should I close credit cards after paying them off?",
        a: "Usually not. Keeping an older card open and lightly used helps your credit history length and utilization.",
      },
      {
        q: "What is a sinking fund?",
        a: "Money you set aside monthly for a known future cost, like car repairs or holidays, so it doesn't land on a card.",
      },
    ],
  },

  // ---------------- Saving ----------------
  "saving/why-you-need-an-emergency-fund-first": {
    takeaways: [
      "Without a cushion, the next surprise cost becomes new debt.",
      "Most emergencies cost a few hundred dollars, not thousands.",
      "A small fund protects your debt payoff progress.",
    ],
    example: {
      title: "The $600 repair",
      body: "A $600 car repair put on a 24% card and paid back at $50 a month takes 14 months and costs about $90 in interest. With $1,000 in an emergency fund, you pay cash and refill the $600 at $100 a month over six months -- no interest, and your debt plan stays on schedule.",
    },
    faqs: [
      {
        q: "Should I save or pay off debt first?",
        a: "Most people do best building a starter fund of $500 to $1,000, then attacking high-interest debt.",
      },
      {
        q: "What counts as an emergency?",
        a: "Something unexpected and necessary: a car repair, a medical bill, a lost paycheck. Planned costs like holidays need their own fund.",
      },
    ],
  },
  "saving/how-big-should-your-emergency-fund-be": {
    takeaways: [
      "Stage 1: $500 to $1,000. Stage 2: one month of essentials. Stage 3: three to six months.",
      "Count essential expenses, not your full lifestyle.",
      "Aim higher if your income varies or you're the only earner.",
    ],
    example: {
      title: "$2,500 a month in essentials",
      body: "Stage 1: $1,000. Stage 2: $2,500. Stage 3: $7,500 for three months or $15,000 for six. Saving $250 a month, stage 1 takes 4 months and stage 2 another 6 -- protection within a year, long before the full target.",
    },
    faqs: [
      {
        q: "Is three months of expenses enough?",
        a: "For a stable job with two earners in the household, often yes. Variable income or a single earner points toward six.",
      },
      {
        q: "Should my emergency fund be invested?",
        a: "No. Keep it in a savings account you can reach within a day or two; investments can be down right when you need them.",
      },
    ],
  },
  "saving/automating-savings-so-its-not-a-decision": {
    takeaways: [
      "Automatic transfers remove the monthly decision to save.",
      "Schedule them for payday, before spending starts.",
      "Start small and raise the amount with every raise.",
    ],
    example: {
      title: "$25 a paycheck",
      body: "$25 every two weeks is $650 a year. Add $10 per paycheck after each raise and in three years you're saving $55 per paycheck -- $1,430 a year -- without ever changing your budget in one big step.",
    },
    faqs: [
      {
        q: "Should savings be at a different bank?",
        a: "It helps. A separate bank makes impulse transfers a little harder, and the account is still easy to reach in a real emergency.",
      },
      {
        q: "How much should I automate?",
        a: "An amount you won't miss. Keeping a small transfer going beats stopping a big one.",
      },
    ],
  },
  "saving/balancing-saving-with-paying-off-debt": {
    takeaways: [
      "Order: starter fund, then high-interest debt, then the full emergency fund.",
      "Credit card interest almost always beats savings account interest.",
      "Low-interest debt versus investing is a judgment call.",
    ],
    example: {
      title: "Where $400 a month goes",
      body: "With $300 saved and a $5,000 card at 23%: put $400 a month into savings until you reach $1,000 (2 months). Then send the $400 to the card -- paying down 23% interest beats any savings rate. When the card is paid off, send the $400 back to savings until you have three months of expenses.",
    },
    faqs: [
      {
        q: "Should I pay off debt or invest?",
        a: "Pay off high-interest debt first. For low-rate debt, many people split extra money between the debt and retirement savings, especially to get an employer match.",
      },
      {
        q: "What counts as high-interest debt?",
        a: "Double-digit rates -- most credit cards and many personal loans.",
      },
    ],
  },
  "saving/setting-a-savings-goal-youll-actually-hit": {
    takeaways: [
      "A real goal has an amount, a purpose and a date.",
      "Amount needed / months left = the monthly transfer.",
      "If it doesn't fit, change the date or the amount -- not the plan.",
    ],
    example: {
      title: "A $3,000 goal by next June",
      body: "Seven months away with $200 already saved: ($3,000 - $200) / 7 = $400 a month, or about $185 per biweekly paycheck. If $400 doesn't fit, a $300 transfer reaches the goal in about 10 months -- a later date you'll actually hit.",
    },
    faqs: [
      {
        q: "How do I figure out how much to save each month?",
        a: "Subtract what you have from the goal and divide by the months until your target date.",
      },
      {
        q: "Should each goal have its own account?",
        a: "Separate accounts or labeled sub-accounts keep goal money from mixing with your emergency fund.",
      },
    ],
  },

  // ---------------- Credit ----------------
  "credit/what-actually-makes-up-your-credit-score": {
    takeaways: [
      "Payment history (about 35%) and amounts owed (about 30%) matter most.",
      "One 30-day late payment can stay on your report for up to seven years.",
      "Utilization is the fastest factor to improve.",
    ],
    example: {
      title: "Where to put the effort",
      body: "Two-thirds of a FICO score comes from paying on time and how much of your credit you use. Setting autopay for every minimum protects the 35%. Paying a $3,000 balance on a $6,000 limit down to $600 takes utilization from 50% to 10%, which can lift a score within a billing cycle or two.",
    },
    faqs: [
      {
        q: "What hurts a credit score the most?",
        a: "Late payments, especially 30 or more days late, and high balances relative to your limits.",
      },
      {
        q: "How long does a late payment stay on a credit report?",
        a: "Up to seven years, though its effect fades over time if you pay on time afterward.",
      },
    ],
  },
  "credit/credit-utilization-the-number-most-people-ignore": {
    takeaways: [
      "Utilization is your balance divided by your limit, per card and overall.",
      "Under 30% is good; under 10% is better.",
      "The statement balance is what usually gets reported, even if you pay in full.",
    ],
    example: {
      title: "Paying before the statement closes",
      body: "A $2,400 limit, $1,500 in monthly spending, paid in full every month. On the statement date, the reported balance is $1,500 -- 63% utilization -- even though you never pay interest. Paying $1,300 a few days before the statement closes leaves $200 reported, about 8%.",
    },
    faqs: [
      {
        q: "What is a good credit utilization ratio?",
        a: "Under 30% is generally good, and under 10% is better if you're trying to maximize your score.",
      },
      {
        q: "Does paying in full mean 0% utilization?",
        a: "Not necessarily. The balance on your statement date is usually what's reported. Pay before the statement closes to report a lower balance.",
      },
    ],
  },
  "credit/building-credit-without-carrying-a-balance": {
    takeaways: [
      "You don't need to pay interest to build credit.",
      "Use a card for planned purchases and pay the statement in full.",
      "A secured card builds credit the same way as a regular card.",
    ],
    example: {
      title: "Building credit on $60 a month",
      body: "Put a $15 streaming bill and $45 of gas on a card each month and autopay the full statement. Each month reports an on-time payment and low utilization, with $0 in interest. Carrying the $60 at 25% would cost about $15 a year and build credit no faster.",
    },
    faqs: [
      {
        q: "Do I need to carry a balance to build credit?",
        a: "No. Paying the statement in full builds credit the same way and costs no interest.",
      },
      {
        q: "How does a secured card work?",
        a: "You put down a deposit that usually sets your limit, then use it like any card. It reports to the credit bureaus the same way.",
      },
    ],
  },
  "credit/reading-your-credit-report-for-errors": {
    takeaways: [
      "Free reports from all three bureaus are available weekly at AnnualCreditReport.com.",
      "Look for unknown accounts, wrong late payments, wrong balances and accounts that should be closed.",
      "Dispute errors in writing; bureaus generally must investigate within 30 days.",
    ],
    example: {
      title: "Finding and fixing one error",
      body: "Your Experian report shows a 30-day late payment on a car loan you paid on time. You download the bank statement showing the payment cleared two days before the due date, file a dispute with Experian online, and attach the statement. Once the investigation corrects it, the late mark comes off.",
    },
    faqs: [
      {
        q: "Is checking my credit report bad for my score?",
        a: "No. Checking your own report is a soft inquiry and doesn't affect your score.",
      },
      {
        q: "Where do I get a free credit report?",
        a: "AnnualCreditReport.com, the site authorized by federal law, offers free weekly reports from Equifax, Experian and TransUnion.",
      },
    ],
  },
  "credit/when-to-and-not-to-open-new-credit": {
    takeaways: [
      "A hard inquiry usually drops a score a few points for a short time.",
      "Several applications close together look riskier to lenders.",
      "Avoid new accounts in the 6 to 12 months before a mortgage.",
    ],
    example: {
      title: "The store-card discount",
      body: "A store offers 15% off a $200 purchase -- $30 -- for opening a card. You get a hard inquiry, a new account that lowers your average account age, and a new line you might be tempted to use. If a mortgage application is six months away, the $30 isn't worth the risk to your approval or rate.",
    },
    faqs: [
      {
        q: "How long does a hard inquiry affect my credit?",
        a: "It stays on your report for two years, but its effect on your score usually fades well before that.",
      },
      {
        q: "Does checking my rate hurt my credit?",
        a: "Prequalification usually uses a soft inquiry, which doesn't affect your score. A full application usually triggers a hard inquiry.",
      },
    ],
  },

  // ---------------- Financial freedom ----------------
  "financial-freedom/what-financial-freedom-actually-means-for-you": {
    takeaways: [
      "\"Financial freedom\" means different things to different people; define yours first.",
      "Pick the kind: covering expenses without work, a lifestyle change, or no longer living paycheck to paycheck.",
      "A specific definition is what turns a wish into a plan.",
    ],
    example: {
      title: "Three definitions, three plans",
      body: "Definition A: \"stop living paycheck to paycheck\" -- a one-month buffer of $3,000 and no card balance, reachable in about a year at $250 a month. Definition B: \"switch to a job paying $15,000 less\" -- lower yearly costs by $15,000, or save enough to cover the gap for a few years before switching. Definition C: \"cover $40,000 a year without working\" -- an invested target of about $1,000,000. Same phrase, very different numbers and timelines.",
    },
    faqs: [
      {
        q: "What does financial freedom mean?",
        a: "It depends on the person: for some it's no longer living paycheck to paycheck, for others it's covering expenses without working. It becomes a goal once you define it specifically.",
      },
      {
        q: "Do I need a large income to reach financial freedom?",
        a: "Not for every definition. Ending paycheck-to-paycheck living depends more on a buffer and a plan than on income; covering all expenses without work takes a much larger number.",
      },
    ],
  },
  "financial-freedom/turning-a-vague-goal-into-a-number-and-a-date": {
    takeaways: [
      "Any goal can become a number and a date.",
      "Full financial independence is often estimated at 25 times yearly expenses.",
      "(Number - progress) / months left = the monthly amount.",
    ],
    example: {
      title: "A three-month career break",
      body: "Essential expenses are $3,200 a month, so the goal is $9,600. You have $2,400 saved and want it in 18 months: ($9,600 - $2,400) / 18 = $400 a month. For full independence on $40,000 a year in spending, the 25x rule points to $1,000,000.",
    },
    faqs: [
      {
        q: "What is the 25x rule?",
        a: "A rule of thumb that you need about 25 times your yearly expenses invested to cover them indefinitely, based on withdrawing about 4% a year.",
      },
      {
        q: "What if my monthly number is too high?",
        a: "Move the date out, lower the number, or find room in the budget. Leaving the goal vague is the one choice that doesn't work.",
      },
    ],
  },
  "financial-freedom/tracking-net-worth-instead-of-just-your-bank-balance": {
    takeaways: [
      "Net worth = everything you own minus everything you owe.",
      "Paying down debt from checking doesn't change net worth -- and that's correct.",
      "Track the trend monthly or quarterly, not daily.",
    ],
    example: {
      title: "A quick net worth check",
      body: "Checking $1,800, savings $4,500, 401(k) $22,000 and a car worth $9,000: $37,300 owned. Card balance $3,200, car loan $7,500 and student loan $14,000: $24,700 owed. Net worth is $12,600. If it was $10,900 three months ago, you're up $1,700 even if checking looks the same.",
    },
    faqs: [
      {
        q: "Should I include my car and home in net worth?",
        a: "Yes, at a realistic value, along with the loans against them. Some people also track a version without the car for a stricter view.",
      },
      {
        q: "Is a negative net worth bad?",
        a: "It's common early on, especially with student loans. The direction of the trend matters more than the starting point.",
      },
    ],
  },
  "financial-freedom/what-changes-once-youre-debt-free": {
    takeaways: [
      "Redirect your old debt payments on purpose, or they'll vanish into spending.",
      "Finish the emergency fund if you paused it.",
      "Check your credit -- utilization likely dropped a lot.",
    ],
    example: {
      title: "Where $400 a month goes next",
      body: "You were paying $400 a month toward debt. Now $200 goes to the emergency fund until it reaches three months of expenses, $150 raises your retirement contribution, and $50 becomes a planned fun budget. In a year that's $2,400 saved and $1,800 invested instead of $4,800 that slowly disappeared.",
    },
    faqs: [
      {
        q: "What should I do after paying off debt?",
        a: "Redirect the payment amount to savings and retirement, finish your emergency fund, and set the next goal.",
      },
      {
        q: "Should I close my paid-off credit cards?",
        a: "Usually keep older cards open and lightly used; closing them can raise utilization and shorten your credit history.",
      },
    ],
  },
  "financial-freedom/building-the-next-five-years-not-just-the-next-paycheck": {
    takeaways: [
      "Paycheck planning keeps you stable; a quarterly check-in moves you forward.",
      "Each quarter: check net worth, your freedom number and your goals.",
      "Most quarters the answer is to keep going -- and that's fine.",
    ],
    example: {
      title: "A 20-minute quarterly check-in",
      body: "Net worth went from $12,600 to $14,100 (+$1,500). The career-break fund is at $4,800 of $9,600, on pace for the date. A $3,000 raise came through, so $100 a month more goes to savings. A car purchase is planned in two years, so you start a $150-a-month fund now. Done until next quarter.",
    },
    faqs: [
      {
        q: "How often should I review my financial plan?",
        a: "A short check-in every quarter works for most people, with a deeper review once a year or after a big life change.",
      },
      {
        q: "What should a five-year plan include?",
        a: "Your net worth target, big planned purchases, debt payoff dates and savings goals with amounts and dates.",
      },
    ],
  },
}

export function getLessonExtra(courseSlug: string, lessonSlug: string): LessonExtra | undefined {
  return LESSON_EXTRAS[`${courseSlug}/${lessonSlug}`]
}
