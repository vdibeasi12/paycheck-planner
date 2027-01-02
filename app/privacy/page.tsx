import type { Metadata } from "next"

// Own title/description (Nov 29 2026): without these this page inherited the homepage title, one of 7 pages sharing it in Search Console.
export const metadata: Metadata = {
  title: "Privacy Policy - Paycheck Planner",
  description:
    "How Paycheck Planner (DiBeasi Global Investments LLC) collects, uses, protects and shares your data, and how to disconnect accounts or delete your data.",
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#020617] text-white py-12">
      <div className="max-w-4xl mx-auto px-6">
        <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-gray-500 text-sm mb-8">Last updated: January 2, 2027</p>

        <div className="space-y-6 text-gray-300 text-sm leading-relaxed">
          <section>
            <p>
              This Privacy Policy explains how DiBeasi Global Investments LLC, doing business as
              "Paycheck Planner" ("Company", "we", "us", or "our"), collects, uses, and shares
              personal information when you use Paycheck Planner (the "Service"), including our
              website, web application, and mobile apps. By using the Service you agree to this
              Policy.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">1. Information We Collect</h2>
            <ul className="list-disc list-inside space-y-1 mt-2">
              <li><strong>Account data:</strong> email address, name, and authentication details (including Google sign-in if you use it).</li>
              <li><strong>Financial data you enter:</strong> debts, bills, income, goals, and related figures you choose to input.</li>
              <li><strong>Connected account data (Autopilot plan):</strong> if you connect a bank, credit card or loan account, read-only account names, types and balances, and for credit cards and loans details such as the credit limit, interest rate, minimum payment and due date, imported through Plaid.</li>
              <li><strong>Statement uploads:</strong> if you upload a bank statement (CSV or PDF) on the Import page, the transactions in that file, which we use to find recurring bills and income.</li>
              <li><strong>Billing data:</strong> subscription tier and status. Card details are handled by our payment processors, not stored by us.</li>
              <li><strong>Usage data:</strong> device and browser type, IP address, pages or screens viewed, and similar diagnostic information.</li>
              <li><strong>Cookies and similar technologies:</strong> used to keep you signed in and to understand aggregate usage.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">2. How We Use Information</h2>
            <ul className="list-disc list-inside space-y-1 mt-2">
              <li>Provide, maintain, and secure the Service.</li>
              <li>Process subscriptions and send service-related communications.</li>
              <li>Provide customer support and respond to your requests.</li>
              <li>Understand aggregate usage to improve the Service.</li>
              <li>Detect, prevent, and address fraud, abuse, or security issues.</li>
              <li>Comply with legal obligations.</li>
            </ul>
            <p className="mt-2">We do not sell your personal information.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">3. Service Providers We Share With</h2>
            <p>
              We share information only as needed to operate the Service, with providers who process
              data on our behalf under their own privacy and security commitments:
            </p>
            <ul className="list-disc list-inside space-y-1 mt-2">
              <li><strong>Supabase</strong> - database, authentication, and storage.</li>
              <li><strong>Stripe</strong> - payment processing for web subscriptions.</li>
              <li><strong>Apple App Store / Google Play and RevenueCat</strong> - processing and management of mobile in-app subscriptions.</li>
              <li><strong>Resend</strong> - transactional and notification emails.</li>
              <li><strong>Vercel</strong> - application hosting and basic analytics.</li>
              <li><strong>Google</strong> - optional single sign-on.</li>
              <li><strong>Plaid</strong> (Autopilot plan) - secure, read-only access to the bank, credit card and loan accounts you choose to connect.</li>
              <li>
                <strong>Anthropic</strong> - powers our AI features: the AI chat assistant, the AI insight on the dashboard, photo capture of
                bills, statements and paystubs, and PDF statement import. Nothing is sent to Anthropic until you choose
                Allow in the app. After that, the question you ask or the document you upload is sent, and for the AI chat and the dashboard insight a
                summary of the balances, income, bills, debts and goals you have entered is included so the answer can use
                your own numbers. Under Anthropic&apos;s commercial terms this data is not used to train its models. You can
                stop sharing at any time from the AI Chat page. We keep a dated record on your account of when you
                allowed or stopped sharing. If you flag an AI answer as wrong, that question and answer are stored with
                your feedback so we can review and fix it.
              </li>
            </ul>
            <p className="mt-2">
              We may also disclose information if required by law, to enforce our Terms, or to protect
              the rights, safety, and security of our users or the Company.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">4. Bank and Credit Card Connections (Plaid)</h2>
            <p>
              On the Autopilot plan you can connect bank, credit card and loan accounts. We use Plaid
              Inc. to do this. Access is read-only: we receive account names, types and balances, and
              for credit cards and loans, details such as the balance, credit limit, interest rate,
              minimum payment and due date. We use this information to keep the balances and debts in
              your plan up to date and to recalculate figures such as Safe to Spend.
            </p>
            <p className="mt-2">
              We do not move money, initiate payments or transfers, or receive your bank or card login
              credentials. You sign in with your bank through Plaid, not through us. Plaid gives us a
              token that lets us request updated information; we keep it in our database, never show
              it in the app, and revoke it when you disconnect. Transaction history is not imported
              through Plaid; transactions only reach us if you upload a statement file yourself.
            </p>
            <p className="mt-2">
              You can disconnect a connected institution at any time from the connections section of your Account settings.
              Disconnecting revokes our access at Plaid and stops further updates. Balances and debts
              that were already imported stay in your plan as your own entries until you edit or
              delete them, or delete your account. Plaid&apos;s handling of your information is
              governed by{" "}
              <a href="https://plaid.com/legal/#end-user-privacy-policy" className="text-green-500 hover:text-green-400">
                Plaid&apos;s End User Privacy Policy
              </a>
              . For a plain-language overview, see our{" "}
              <a href="/security" className="text-green-500 hover:text-green-400">
                Security &amp; Privacy
              </a>{" "}
              page.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">5. Data Retention and Deletion</h2>
            <p>
              We keep your information for as long as your account is active or as needed to provide
              the Service. You can delete your account at any time from your account settings, which
              permanently removes Your Data (including financial entries and any connected-account
              data) from our active systems right away. Residual copies in encrypted backups are
              removed within 30 days as those backups roll over. Usage events that never contained
              your financial information remain in aggregate statistics but are no longer linked to
              your account. We, and our payment processors (Stripe, Apple and Google), may retain
              limited records where required by law or for legitimate business purposes such as tax
              and transaction records.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">6. Security</h2>
            <p>
              We use technical and organizational measures to protect your information, including
              encryption in transit and at rest and access controls. No method of transmission or
              storage is completely secure, so we cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">7. Your Privacy Rights</h2>
            <p>
              <strong>California (CCPA/CPRA).</strong> California residents have the right to know
              what personal information we collect, to request access or deletion, to request
              correction, and to opt out of the "sale" or "sharing" of personal information. We do
              not sell or share personal information as those terms are defined under California law.
              We will not discriminate against you for exercising these rights.
            </p>
            <p className="mt-2">
              <strong>EU/UK (GDPR).</strong> If you are in the European Economic Area or United
              Kingdom, you have rights to access, correct, delete, restrict, or port your personal
              data, and to object to certain processing.
            </p>
            <p className="mt-2">
              To exercise any of these rights, email us at support@paycheckplanner.ai. You can also
              delete your account directly in the app at any time.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">8. Children's Privacy</h2>
            <p>
              The Service is not directed to children under 13, and we do not knowingly collect
              personal information from children under 13. If you believe a child has provided us
              information, contact us and we will delete it. The Service is intended for users 18 and
              older.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">9. Changes to This Policy</h2>
            <p>
              We may update this Policy from time to time. We will post the updated version here and
              revise the "Last updated" date above. Material changes may be communicated through the
              Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">10. Contact Us</h2>
            <p>
              Questions about this Policy? Contact DiBeasi Global Investments LLC at
              support@paycheckplanner.ai.
            </p>
          </section>

          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mt-8">
            <p className="text-blue-400 text-xs">
              <strong>Last Updated:</strong> January 2, 2027. We may update this policy at any time;
              please review it periodically.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}