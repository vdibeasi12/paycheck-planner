'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import AppQrCode from './AppQrCode'
import { isNativeApp } from '@/lib/platform'

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

// `compact` (Nov 29 2026): inside the logged-in app the full marketing footer
// -- legal paragraphs, the app-download promo and six link columns -- sat
// under every screen, including the dashboard. The app gets one slim line
// with the links people actually need there; public pages keep the full one.
export default function Footer({ compact = false }: { compact?: boolean }) {
  // The homepage has its own full "Your Financial Plan. In Your Pocket."
  // section with a phone mockup right above the footer -- per Vince's Aug
  // 23 2026 feedback, having this same Google Play pitch repeated again
  // immediately below it read as a redundant, competing section rather
  // than a footer utility. Everywhere else, this is the only app promo on
  // the page, so it stays.
  const pathname = usePathname()
  const isHomepage = pathname === '/'

  // Nov 29 2026: never show the app-download promo inside the native apps.
  // Its only guard was a CSS width breakpoint (hidden md:block), and App
  // Review tests on an iPad Air 11-inch, which is wider than md -- so the iOS
  // app showed a Google Play badge and QR code to the reviewer (Guideline
  // 2.3.10). Layout effect, not useEffect, so it flips before first paint.
  const [inNativeApp, setInNativeApp] = useState(false)
  useIsoLayoutEffect(() => {
    setInNativeApp(isNativeApp())
  }, [])

  if (compact) {
    return (
      <footer className="border-t border-default px-6 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} Paycheck Planner. Planning tools, not financial advice.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link href="/whats-new" className="hover:text-primary">What&apos;s new</Link>
            <Link href="/support" className="hover:text-primary">Help</Link>
            <Link href="/security" className="hover:text-primary">Security</Link>
            <Link href="/privacy" className="hover:text-primary">Privacy</Link>
            <Link href="/terms" className="hover:text-primary">Terms</Link>
            <Link href="/disclaimer" className="hover:text-primary">Disclaimer</Link>
            <Link href="/account/delete-info" className="hover:text-primary">Delete my data</Link>
          </nav>
        </div>
      </footer>
    )
  }

  return (
    <footer className="border-t border-gray-800 bg-[#020617]">
      <div className="flex justify-center px-6 py-12">
        <div className="w-full max-w-6xl">
          {/* Get the App - store badge + QR code. Hidden on any phone-width
              screen (Chrome mobile, Safari mobile, the native app -- all of
              them) via a pure CSS breakpoint, since JS-based native-app
              detection wasn't reliably matching what's actually being tested
              against. Only ever shows on desktop/tablet-width web.
              Both stores are live (iOS since Dec 23 2026). Each button names
              its store and passes ?store= so it opens that store on any
              device; the QR code carries no store and lets /app pick by
              phone. Skipped entirely on the homepage -- see isHomepage
              above -- since the homepage already pitches the app with its
              own dedicated section. */}
          {!isHomepage && !inNativeApp && (
          <div className="mb-12 hidden rounded-2xl border border-gray-800 bg-[#0f172a] p-6 md:block">
            <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
              <div className="text-center md:text-left">
                <h3 className="text-lg font-bold text-white">Get the Paycheck Planner app</h3>
                <p className="mt-1 text-sm text-gray-400">
                  Available on the App Store and Google Play.
                </p>
                <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row md:items-start">
                  <a href="/app?s=footer&store=play"
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-700 bg-black px-4 py-2 text-sm text-gray-200 transition hover:border-gray-500"
                  >
                    <span className="text-xs text-gray-400">Get it on</span>
                    <span className="font-semibold">Google Play</span>
                  </a>
                  <a href="/app?s=footer&store=ios"
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-700 bg-black px-4 py-2 text-sm text-gray-200 transition hover:border-gray-500"
                  >
                    <span className="text-xs text-gray-400">Download on the</span>
                    <span className="font-semibold">App Store</span>
                  </a>
                </div>
              </div>

              {/* Not a link. Clicking a QR code on the machine you are
                  already sitting at accomplishes nothing -- the code exists
                  for the phone, and the store link is right there to its
                  left for anyone who wants to click something. */}
              <div className="flex flex-col items-center">
                <div
                  className="flex items-center justify-center rounded-lg border border-gray-700 bg-white p-2"
                  title="Scan to get the Paycheck Planner app"
                >
                  <AppQrCode className="h-36 w-36" />
                </div>
                <p className="mt-2 text-xs text-gray-500">Scan with iPhone or Android</p>
              </div>
            </div>
          </div>
          )}

          {/* Footer Links Grid -- reorganized into 5 focused groups (Aug 23
              2026) instead of one long "Product" column with everything
              crammed in. Same links, same SEO/internal-linking value (see
              Aug 18 2026 note below on why these are linked from the footer
              at all) -- just grouped so the footer reads as intentional. */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 mb-12 md:grid-cols-3 md:gap-10 lg:grid-cols-6 lg:gap-12">
            {/* Product */}
            <div className="text-center">
              <h3 className="font-bold text-lg mb-4 text-white">Product</h3>
              <div className="space-y-2 text-gray-400 text-sm">
                <p><Link href="/features" className="hover:text-white transition">Features</Link></p>
                <p><Link href="/pricing" className="hover:text-white transition">Pricing</Link></p>
                <p><Link href="/ai-chat" className="hover:text-white transition">AI Chat</Link></p>
                <p><Link href="/whats-new" className="hover:text-white transition">What&apos;s New</Link></p>
                <p><Link href="/calculators" className="hover:text-white transition">Calculators</Link></p>
                <p><Link href="/calculators/safe-to-spend" className="hover:text-white transition">Safe to Spend Calculator</Link></p>
              </div>
            </div>

            {/* In the app -- Sep 12 2026. These four are the features the app
                is actually built around, and until now not one of them was
                linked anywhere outside the signed-in sidebar: someone who
                landed on the marketing site had no way to even learn Safe to
                Spend exists.

                Unlike every other column here, these are auth-gated (see
                PROTECTED in middleware.ts), so a logged-out visitor clicking
                one lands on /login?redirectTo=<path> and is returned here
                after signing in -- deliberate, and the reason /safe-to-spend
                was added to PROTECTED in the same change (its page.tsx
                redirected on its own, which threw the destination away and
                dumped the visitor on a bare login form).

                They are not indexable and are not in sitemap.xml, so this
                column is a product/navigation aid, not an SEO play like the
                Tools column below. */}
            <div className="text-center">
              <h3 className="font-bold text-lg mb-4 text-white">In the app</h3>
              <div className="space-y-2 text-gray-400 text-sm">
                <p><Link href="/safe-to-spend" className="hover:text-white transition">Safe to Spend</Link></p>
                <p><Link href="/paycheck-shield" className="hover:text-white transition">Paycheck Shield</Link></p>
                <p><Link href="/survival-mode" className="hover:text-white transition">Survival Mode</Link></p>
                <p><Link href="/paycheck-autopilot" className="hover:text-white transition">Paycheck Autopilot</Link></p>
                <p><Link href="/debt-payoff-calculator" className="hover:text-white transition">Payoff Calculator</Link></p>
              </div>
            </div>

            {/* Tools -- Aug 18 2026: these marketing/content pages were only
                ever reachable via sitemap.xml, with no link from the
                homepage, nav, or footer. Search Console flagged all of them
                "Discovered - currently not indexed" -- Google found the URLs
                but had no internal-link signal telling it they were worth
                crawling. Linking them from the footer (rendered on every
                page) gives them real internal PageRank instead of relying on
                the sitemap alone. */}
            <div className="text-center">
              <h3 className="font-bold text-lg mb-4 text-white">Tools</h3>
              <div className="space-y-2 text-gray-400 text-sm">
                <p><Link href="/money-score" className="hover:text-white transition">Money Score</Link></p>
                <p><Link href="/budget-by-salary" className="hover:text-white transition">Budget by Salary</Link></p>
                <p><Link href="/debt-payoff-plans" className="hover:text-white transition">Debt Payoff Plans</Link></p>
                <p><Link href="/challenge" className="hover:text-white transition">30-Day Challenge</Link></p>
                {/* Public, priority 0.7 in sitemap.xml, and linked from
                    nowhere on the site until Sep 12 2026 -- exactly the
                    "Discovered - currently not indexed" case the rest of
                    this column was created to fix. */}
                <p><Link href="/best-budgeting-apps-paycheck-to-paycheck" className="hover:text-white transition">Best Budgeting Apps</Link></p>
              </div>
            </div>

            {/* Resources */}
            <div className="text-center">
              <h3 className="font-bold text-lg mb-4 text-white">Resources</h3>
              <div className="space-y-2 text-gray-400 text-sm">
                <p><Link href="/worksheet" className="hover:text-white transition">Free Worksheet</Link></p>
                <p><Link href="/university" className="hover:text-white transition">University</Link></p>
                <p><Link href="/blog" className="hover:text-white transition">Blog</Link></p>
                <p><Link href="/compare" className="hover:text-white transition">Compare Apps</Link></p>
              </div>
            </div>

            {/* Company */}
            <div className="text-center">
              <h3 className="font-bold text-lg mb-4 text-white">Company</h3>
              <div className="space-y-2 text-gray-400 text-sm">
                <p><Link href="/about" className="hover:text-white transition">About</Link></p>
                <p><Link href="/contact" className="hover:text-white transition">Contact</Link></p>
                <p><Link href="/support" className="hover:text-white transition">Support</Link></p>
                {/* Social profiles (Dec 30 2026). The LinkedIn company page
                    was created this day and nothing on the site pointed at
                    it, or at the YouTube channel or X account that already
                    promote the app. Plain external links, opened in a new
                    tab so a visitor does not lose their place here. */}
                <p><a href="https://www.linkedin.com/company/paycheck-planner/" target="_blank" rel="noopener" className="hover:text-white transition">LinkedIn</a></p>
                <p><a href="https://www.youtube.com/@thedailyyield-io" target="_blank" rel="noopener" className="hover:text-white transition">YouTube</a></p>
                <p><a href="https://x.com/PaycheckPlanner" target="_blank" rel="noopener" className="hover:text-white transition">X</a></p>
              </div>
            </div>

            {/* Legal */}
            <div className="text-center">
              <h3 className="font-bold text-lg mb-4 text-white">Legal</h3>
              <div className="space-y-2 text-gray-400 text-sm">
                <p><Link href="/security" className="hover:text-white transition">Security &amp; Privacy</Link></p>
                <p><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></p>
                <p><Link href="/terms" className="hover:text-white transition">Terms of Service</Link></p>
                <p><Link href="/disclaimer" className="hover:text-white transition">Disclaimer</Link></p>
                {/* Google Play requires a publicly reachable account/data
                    deletion URL for any app that collects user data. The
                    page existed and was public, but was reachable only from
                    inside /account -- i.e. only after logging in, which is
                    the one thing a reviewer checking this cannot do. */}
                <p><Link href="/account/delete-info" className="hover:text-white transition">Delete My Data</Link></p>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-800 pt-8">
            {/* Disclaimers & Legal Section -- kept in full (this is real
                trust-building copy for a finance app) but toned down
                visually per Vince's Aug 23 2026 feedback: dropped the bold
                "Legal Disclaimer:" / "Important Notice:" / "Data Security:"
                lead-ins down to a muted, non-bold label so this whole block
                recedes instead of competing with the footer nav above it. */}
            <div className="space-y-4 mb-8">
              <div className="text-gray-600 text-[11px] leading-relaxed space-y-3">
                <p>
                  <span className="text-gray-500 font-medium">Legal Disclaimer.</span> Paycheck Planner is an independent financial management platform and is not affiliated with, endorsed by, or associated with any bank, lender, or third-party financial institution. We provide educational content and planning tools, not financial advice.
                </p>

                <p>
                  <span className="text-gray-500 font-medium">Important Notice.</span> Paycheck Planner does not provide financial, legal, or investment advice. Our tools are for informational and planning purposes only. Always consult with a licensed financial advisor before making major financial decisions. Past performance does not guarantee future results. All financial projections are estimates based on provided inputs and may not reflect actual outcomes.
                </p>

                <p>
                  <span className="text-gray-500 font-medium">Data Security.</span> Your financial data is protected with encryption in transit and at rest along with access controls. No online service is completely secure, and your information is never shared without your consent except as described in our Privacy Policy.
                </p>
              </div>

              {/* Copyright & Legal Ownership */}
              <div className="border-t border-gray-800 pt-6 text-gray-600 text-[11px] space-y-2 text-center">
                <p>
                  &copy; {new Date().getFullYear()} Paycheck Planner. All rights reserved.
                </p>
                <p>
                  <span className="font-medium">Legal Operator &amp; Property Owner.</span> DiBeasi Global Investments LLC, doing business as "Paycheck Planner". All intellectual property, trademarks, content, technology, and proprietary materials are the exclusive property of DiBeasi Global Investments LLC. Unauthorized use or reproduction is prohibited.
                </p>
                <p>
                  <a href="https://dgillc.us" target="_blank" rel="noopener" className="text-gray-500 underline-offset-2 hover:text-gray-300 hover:underline">dgillc.us</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
