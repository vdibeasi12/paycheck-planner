import type { Metadata } from "next"
import Link from "next/link"

// Jan 1 2027. A plain-language security and privacy page. The site had no
// single place that explained, without legal wording, how bank connections
// work, what is stored, and how to disconnect or delete -- the questions a
// person asks before trusting a finance app with their numbers. Every
// statement here describes what the code actually does (see lib/plaid.ts,
// app/api/plaid/*, app/api/account/delete, app/api/transactions/import) and
// matches the Privacy Policy, which remains the governing document.

export const metadata: Metadata = {
  title: "Security & Privacy - How Paycheck Planner Protects Your Data",
  description:
    "How Paycheck Planner keeps your financial information safe: read-only bank connections through Plaid, no money movement, what we store, two-factor sign-in, and how to disconnect or delete your data.",
  alternates: { canonical: "/security" },
}

const FAQS = [
  {
    q: "Can Paycheck Planner move money out of my accounts?",
    a: "No. Bank connections are read-only. Paycheck Planner cannot move money, make payments or start transfers, and never receives your bank login.",
  },
  {
    q: "Do I have to connect my bank?",
    a: "No. Every plan works with numbers you type in yourself. Connecting accounts is optional and only available on the Autopilot plan, where it keeps balances and debts up to date for you.",
  },
  {
    q: "How long do you keep my data?",
    a: "For as long as you have an account. When you delete it, your data leaves our live systems right away and our encrypted backups within 30 days. Payment records are kept by Stripe, Apple or Google as the law requires.",
  },
  {
    q: "Do you sell my data?",
    a: "No. We do not sell your personal or financial information, and we do not use it for advertising.",
  },
  {
    q: "What happens to my data if I delete my account?",
    a: "Your account and everything in it, including income, bills, debts, goals, imported transactions and connected-account data, is deleted right away, and any bank connections are revoked at Plaid first. Copies in our encrypted backups are gone within 30 days.",
  },
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
      <h2 className="mb-3 text-xl font-bold text-white">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-gray-300">{children}</div>
    </section>
  )
}

export default function SecurityPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }

  return (
    <div className="min-h-screen bg-[#020617] py-12 text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <div className="mx-auto max-w-3xl px-6">
        <h1 className="mb-3 text-4xl font-bold">Security &amp; Privacy</h1>
        <p className="mb-8 text-gray-400">
          You&apos;re trusting us with the numbers that run your life. Here is, in plain language, what we can see, what we
          can&apos;t do, and how you stay in control. The{" "}
          <Link href="/privacy" className="text-green-500 hover:text-green-400">
            Privacy Policy
          </Link>{" "}
          has the full legal detail.
        </p>

        <div className="space-y-6">
          <Section title="The short version">
            <ul className="list-disc space-y-2 pl-5">
              <li>Paycheck Planner can never move money. Bank connections are read-only.</li>
              <li>You never give us your bank password. You sign in with your bank through Plaid.</li>
              <li>We don&apos;t sell your data or use it for ads.</li>
              <li>You can disconnect a bank or delete your whole account yourself, any time, in a few taps.</li>
            </ul>
          </Section>

          <Section title="How bank connections work">
            <p>
              Connecting accounts is optional and part of the Autopilot plan. When you connect, you sign in to your bank
              inside a secure window run by{" "}
              <a href="https://plaid.com/legal/#end-user-privacy-policy" className="text-green-500 hover:text-green-400">
                Plaid
              </a>
              , the company that connects apps to banks for many well-known financial apps. Your bank username and password
              go to Plaid and your bank, never to us.
            </p>
            <p>
              Plaid then shares read-only information with Paycheck Planner: account names and types, current balances, and
              for credit cards and loans, details like the credit limit, interest rate, minimum payment and due date. We use
              it to keep your balances and debts current and to recalculate numbers like Safe to Spend, so you don&apos;t have
              to update them by hand.
            </p>
            <p>
              <strong className="text-white">What we can&apos;t do:</strong> move money, pay bills, start transfers, or open
              anything in your name. We don&apos;t have the access needed for any of that.
            </p>
            <p>
              Your transaction history is not pulled through Plaid. Transactions only reach us if you choose to upload a bank
              statement file on the Import page, where they&apos;re used to find your recurring bills and income.
            </p>
          </Section>

          <Section title="What we store">
            <ul className="list-disc space-y-2 pl-5">
              <li>Your account details: email, name, and sign-in settings.</li>
              <li>The income, bills, debts, goals and balances you enter or connect.</li>
              <li>Any statement files you choose to import, and the transactions in them.</li>
              <li>
                Your subscription status. Card numbers are handled by Stripe, Apple or Google, not stored by us.
              </li>
            </ul>
            <p>
              Everything travels over encrypted connections (HTTPS) and is encrypted at rest in our database. Each account
              can only ever read its own data. That rule is enforced in the database itself, not just in the app.
            </p>
          </Section>

          <Section title="Who else handles your data, and why">
            <p>
              We use a small number of service providers to run Paycheck Planner. They process data only to provide their
              part of the service:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-white">Plaid</strong>: read-only bank connections, if you connect accounts.
              </li>
              <li>
                <strong className="text-white">Supabase</strong>: our database and sign-in.
              </li>
              <li>
                <strong className="text-white">Vercel</strong>: hosting the website and app.
              </li>
              <li>
                <strong className="text-white">Stripe, Apple, Google and RevenueCat</strong>: subscription payments.
              </li>
              <li>
                <strong className="text-white">Resend</strong>: reminder and account emails.
              </li>
              <li>
                <strong className="text-white">Anthropic</strong>: the AI Money Assistant. Nothing is sent until you tap
                Allow, it isn&apos;t used to train AI models, and you can turn it off any time.
              </li>
            </ul>
            <p>
              App store privacy labels list this as data &quot;shared with third parties&quot; because these companies receive
              it. It&apos;s never sold, and it&apos;s only used to run the features you use.
            </p>
          </Section>

          <Section title="Protecting your sign-in">
            <p>
              Turn on two-factor sign-in in your Account settings and every new sign-in needs a code from an authenticator
              app or your email as well as your password. You can also sign in with Google.
            </p>
          </Section>

          <Section title="Sessions and devices">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Once you sign in, you stay signed in on that browser or phone until you sign out, so you don&apos;t have to
                type your password every visit. On a shared or public computer, sign out when you&apos;re done.
              </li>
              <li>
                <strong className="text-white">Sign out of all devices:</strong> in your Account settings, one button ends
                every session on every browser and phone. Use it if you lose a phone or think someone else has signed in,
                then change your password.
              </li>
              <li>
                In the iPhone and Android apps you can turn on an app lock, so Face ID, Touch ID or your fingerprint is
                needed to open the app, right away or after 1, 5 or 15 minutes away.
              </li>
              <li>Deleting your account signs you out everywhere.</li>
            </ul>
          </Section>

          <Section title="You're in control">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-white">Disconnect a bank:</strong> open your Account settings and choose Disconnect next
                to the institution. We revoke our access at Plaid immediately. Balances and debts already imported stay in
                your plan as your own entries until you edit or delete them.
              </li>
              <li>
                <strong className="text-white">Delete everything:</strong> delete your account from your Account settings. It
                happens right away, with no waiting period.{" "}
                <Link href="/account/delete-info" className="text-green-500 hover:text-green-400">
                  See exactly what gets deleted
                </Link>
                .
              </li>
              <li>
                <strong className="text-white">Stop AI sharing:</strong> turn it off from the AI Chat page at any time.
              </li>
            </ul>
          </Section>

          <Section title="How long we keep your data">
            <ul className="list-disc space-y-2 pl-5">
              <li>While you have an account, we keep what you&apos;ve entered or connected so your plan keeps working.</li>
              <li>
                When you delete your account, it&apos;s removed from our live database right away. Our encrypted backups
                roll over, so any copy in them is gone within 30 days.
              </li>
              <li>
                Payment records are kept by Stripe, Apple or Google for tax and fraud-prevention rules, separately from us.
              </li>
              <li>
                Anonymous usage counts, like &quot;a setup step was finished,&quot; stay in our statistics but are no longer
                linked to you. They never include your numbers, bills or questions.
              </li>
            </ul>
          </Section>

          <Section title="Reporting a security issue">
            <p>
              If you think you&apos;ve found a security problem in Paycheck Planner, email{" "}
              <a href="mailto:support@paycheckplanner.ai?subject=Security%20report" className="text-green-500 hover:text-green-400">
                support@paycheckplanner.ai
              </a>{" "}
              with &quot;Security report&quot; in the subject. Tell us what you found, where, and how to reproduce it. Please
              don&apos;t access other people&apos;s data or share the problem publicly until we&apos;ve fixed it. We read every
              report, will reply to let you know we&apos;re on it, and will tell you when it&apos;s fixed.
            </p>
          </Section>

          <Section title="Common questions">
            <div className="space-y-4">
              {FAQS.map((f) => (
                <div key={f.q}>
                  <p className="font-semibold text-white">{f.q}</p>
                  <p className="mt-1 text-gray-400">{f.a}</p>
                </div>
              ))}
            </div>
          </Section>

          <p className="text-sm text-gray-400">
            Have a privacy question? Email{" "}
            <a href="mailto:support@paycheckplanner.ai" className="text-green-500 hover:text-green-400">
              support@paycheckplanner.ai
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  )
}
