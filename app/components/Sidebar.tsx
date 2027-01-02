"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Menu,
  X,
  LayoutDashboard,
  GraduationCap,
  BookOpen,
  MessageSquarePlus,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Shield,
  Settings,
  LogOut,
  TrendingDown,
  LineChart,
  User,
  ChevronDown,
} from "lucide-react"
import Logo from "./Logo"
import GettingStartedModal from "./GettingStartedModal"
import ProductTour from "./ProductTour"
import LocaleCurrencySelector from "./LocaleCurrencySelector"
import ThemeToggle from "./ThemeToggle"
import DisplaySettingsMenu from "./DisplaySettingsMenu"
import { useLocale } from "@/lib/i18n/LocaleProvider"
import { supabase } from "@/lib/supabase/client"
import { hardSignOut } from "@/lib/signOut"

// Jan 2 2027 (product audit, Phase 1; Vince approved): five destinations
// instead of 18 equal links in four theme groups (Money / Grow / Reports /
// Learn). Each destination is named for the question it answers, opens its
// own main page, and lists its sub-pages under it -- expanded only for the
// destination you are in, so the sidebar reads as five choices. Every page
// that was in the old list is still here, at the same URL:
//   Home      Dashboard, Safe to Spend, Calendar
//   Paychecks Paycheck Shield, Income, Bills & Debts, Plan Autopilot, Plan Drift
//   Debt      Debt overview, Payoff Plan, Debt Analytics
//   Progress  Progress overview, Goals, Money Score, Insights, Achievements
//   Profile   Account (also in the top bar)
// Financial Hub and University sit in the footer of the sidebar; the AI
// Money Assistant is the floating button on every page and a Home quick
// action. Survival Mode folded into Safe to Spend (its URL redirects).
// Bills & Debts appears under Paychecks only; the Debt page links to it.
type NavItem = { href: string; labelKey: string }
type NavSection = {
  key: string
  labelKey: string
  href: string
  Icon: typeof LayoutDashboard
  tone: string
  items: NavItem[]
  // Extra paths that count as "in" this destination without a sub-link.
  alsoActive?: string[]
}

const SECTIONS: NavSection[] = [
  {
    key: "home",
    labelKey: "nav.home",
    href: "/dashboard",
    Icon: LayoutDashboard,
    tone: "emerald",
    items: [
      { href: "/dashboard", labelKey: "nav.overview" },
      { href: "/safe-to-spend", labelKey: "nav.safeToSpend" },
      { href: "/calendar", labelKey: "nav.calendar" },
    ],
  },
  {
    key: "paychecks",
    labelKey: "nav.paychecks",
    href: "/paycheck-shield",
    Icon: Shield,
    tone: "blue",
    items: [
      { href: "/paycheck-shield", labelKey: "nav.paycheckShield" },
      { href: "/income", labelKey: "nav.income" },
      { href: "/bills-debts", labelKey: "nav.billsDebts" },
      { href: "/paycheck-autopilot", labelKey: "nav.paycheckAutopilot" },
      { href: "/plan-drift", labelKey: "nav.planDrift" },
    ],
  },
  {
    key: "debt",
    labelKey: "nav.debt",
    href: "/debt",
    Icon: TrendingDown,
    tone: "indigo",
    items: [
      { href: "/debt", labelKey: "nav.overview" },
      { href: "/amortization", labelKey: "nav.payoffPlan" },
      { href: "/analytics", labelKey: "nav.analytics" },
    ],
  },
  {
    key: "progress",
    labelKey: "nav.progress",
    href: "/progress",
    Icon: LineChart,
    tone: "teal",
    items: [
      { href: "/progress", labelKey: "nav.overview" },
      { href: "/goals", labelKey: "nav.goals" },
      { href: "/money-score", labelKey: "nav.moneyScore" },
      { href: "/insights", labelKey: "nav.insights" },
      { href: "/achievements", labelKey: "nav.achievements" },
    ],
  },
  {
    key: "profile",
    labelKey: "nav.profile",
    href: "/account",
    Icon: User,
    tone: "slate",
    items: [],
    alsoActive: ["/mfa"],
  },
]

const LEARN_LINKS = [
  { href: "/blog", labelKey: "nav.financialHub", Icon: BookOpen, tone: "orange" },
  { href: "/university", labelKey: "nav.university", Icon: GraduationCap, tone: "indigo" },
]

// Nov 29 2026 (Vince: "give it color that will attract more people and make
// it look fun and easy to use"): every nav icon sits in a small chip tinted
// with its own color, so each section is recognisable at a glance instead of
// a column of identical gray icons. The active page gets the solid version.
// Translucent tints read on both the dark and the light canvas; full class
// strings are spelled out literally so Tailwind keeps them.
const CHIP: Record<string, { idle: string; active: string }> = {
  emerald: { idle: "bg-emerald-500/15 text-emerald-400", active: "bg-emerald-500 text-white" },
  sky: { idle: "bg-sky-500/15 text-sky-400", active: "bg-sky-500 text-white" },
  rose: { idle: "bg-rose-500/15 text-rose-400", active: "bg-rose-500 text-white" },
  violet: { idle: "bg-violet-500/15 text-violet-400", active: "bg-violet-500 text-white" },
  amber: { idle: "bg-amber-500/15 text-amber-400", active: "bg-amber-500 text-white" },
  green: { idle: "bg-green-500/15 text-green-400", active: "bg-green-500 text-white" },
  indigo: { idle: "bg-indigo-500/15 text-indigo-400", active: "bg-indigo-500 text-white" },
  blue: { idle: "bg-blue-500/15 text-blue-400", active: "bg-blue-500 text-white" },
  fuchsia: { idle: "bg-fuchsia-500/15 text-fuchsia-400", active: "bg-fuchsia-500 text-white" },
  orange: { idle: "bg-orange-500/15 text-orange-400", active: "bg-orange-500 text-white" },
  pink: { idle: "bg-pink-500/15 text-pink-400", active: "bg-pink-500 text-white" },
  yellow: { idle: "bg-yellow-500/15 text-yellow-400", active: "bg-yellow-500 text-yellow-950" },
  teal: { idle: "bg-teal-500/15 text-teal-400", active: "bg-teal-500 text-white" },
  slate: { idle: "bg-slate-500/15 text-slate-400", active: "bg-slate-500 text-white" },
}

function NavChip({ tone, active, children }: { tone: string; active?: boolean; children: ReactNode }) {
  const c = CHIP[tone] ?? CHIP.slate
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
        active ? c.active + " shadow-sm" : c.idle
      }`}
    >
      {children}
    </span>
  )
}


export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const [gsOpen, setGsOpen] = useState(false)
  // True only when the checklist auto-opened itself for a still-onboarding
  // user (see the effect below) -- distinguishes that from someone
  // reopening it later via the nav button, so GettingStartedModal knows
  // whether to show the trimmed first-run checklist or the full one.
  const [gsFirstRun, setGsFirstRun] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [mfaReminder, setMfaReminder] = useState(false)

  // The MFA gate pages are full-screen, blocking interstitials the user must
  // complete before touching the rest of the app -- no nav chrome or
  // onboarding modal should ever render on top of them. This used to be
  // enforced here via a pathname check, but that could disagree with the
  // root layout's own (AAL-status-based) decision of whether to mount this
  // component at all, which caused /mfa/setup to render off-center for
  // not-yet-enrolled users (QA fix, Aug 15 2026). app/layout.tsx is now the
  // single source of truth: it doesn't mount <Sidebar /> at all on /mfa
  // routes (via the x-pathname header set in middleware.ts), so this
  // component no longer needs its own pathname gate.

  // Show the Admin link only to admin accounts.
  useEffect(() => {
    let active = true
    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user
      if (!user) return
      const { data: prof } = await supabase
        .from("profiles")
        .select("is_admin, onboarded")
        .eq("id", user.id)
        .single()
      if (!active) return
      if (prof?.is_admin) setIsAdmin(true)
      // First-run: open the tier-aware checklist for users who haven't finished setup.
      // Nov 29 2026: a brand-new user with no paycheck entered goes to the
      // guided setup (/welcome) first instead -- once per browser session,
      // so "Skip setup for now" is respected. The checklist opens on a
      // later visit as before. Never on /welcome itself.
      if (prof?.onboarded === false) {
        const onWelcome = window.location.pathname.startsWith("/welcome")
        let sentToSetup = false
        if (!onWelcome) {
          let alreadySent = false
          try {
            alreadySent = window.sessionStorage.getItem("pp_welcome_shown") === "1"
          } catch {
            alreadySent = true
          }
          if (!alreadySent) {
            const { count, error: incomeErr } = await supabase
              .from("income")
              .select("id", { count: "exact", head: true })
              .eq("user_id", user.id)
            if (!active) return
            if (!incomeErr && count === 0) {
              try {
                window.sessionStorage.setItem("pp_welcome_shown", "1")
              } catch {
                // ignore -- worst case setup is offered again this session
              }
              sentToSetup = true
              router.push("/welcome")
            }
          }
        }
        if (!onWelcome && !sentToSetup) {
          setGsFirstRun(true)
          setGsOpen(true)
        }
      }

      // Non-blocking login reminder for existing users who skipped MFA setup.
      // Purely a nudge -- MFA stays optional everywhere except the Autopilot
      // bank-connect flow (already enforced separately in PlaidConnectButton).
      // Shown once per browser session so it doesn't nag on every page nav.
      if (prof?.onboarded !== false) {
        try {
          const dismissed = window.sessionStorage.getItem("pp_mfa_reminder_dismissed")
          if (!dismissed) {
            const { data: factors } = await supabase.auth.mfa.listFactors()
            const hasVerified =
              !!factors &&
              Array.isArray(factors.all) &&
              factors.all.some((f) => f.status === "verified")
            if (active && !hasVerified) setMfaReminder(true)
          }
        } catch {
          // Non-critical -- skip the reminder on any error.
        }
      }
    })
    return () => {
      active = false
    }
  }, [])

  const dismissMfaReminder = () => {
    try {
      window.sessionStorage.setItem("pp_mfa_reminder_dismissed", "1")
    } catch {
      // Ignore -- worst case the reminder reappears on next nav this session.
    }
    setMfaReminder(false)
  }

  const p = pathname || ""
  const isActive = (href: string) => p === href || p.startsWith(href + "/")
  const sectionActive = (section: NavSection) =>
    section.items.some((it) => isActive(it.href)) ||
    isActive(section.href) ||
    (section.alsoActive ?? []).some((h) => isActive(h))

  // See lib/signOut.ts / app/auth/signout/route.ts (Aug 18 2026 fix) for why
  // this goes through a server-side route instead of calling
  // supabase.auth.signOut() + window.location.href directly here.
  const signOut = () => hardSignOut()

  const openFeedback = (onNavigate?: () => void) => {
    onNavigate?.()
    window.dispatchEvent(new CustomEvent("open-feedback"))
  }

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1 px-3">
      {/* Account + Sign out moved out of this list entirely and up next to
          the language/currency widget at the top of the screen (Vince, Aug
          27 2026) -- see the fixed top-right widget (desktop) and mobile
          top bar below. Account is where people manage their payment plan,
          so it needed to be somewhere always visible, not just reachable
          by scrolling this nav (it used to be the last item in LINKS, with
          Sign out dead last after the divider). */}
      {/* Getting Started sits above Dashboard (Vince, Aug 27 2026) -- it's
          the first thing a still-onboarding user should see, and previously
          it rendered directly under the Dashboard link where it read as a
          Dashboard sub-item rather than its own top-level entry. */}
      <button
        onClick={() => {
          onNavigate?.()
          setGsFirstRun(false)
          setGsOpen(true)
        }}
        data-tour="nav-getting-started"
        className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[15px] font-medium text-emphasis transition hover:bg-white/5 hover:text-primary"
      >
        <NavChip tone="amber">
          <Sparkles size={17} />
        </NavChip>
        {t("nav.gettingStarted")}
      </button>

      {SECTIONS.map((section) => {
        const inSection = sectionActive(section)
        const { Icon } = section
        return (
          <div key={section.key} className="mt-1">
            <Link
              href={section.href}
              onClick={onNavigate}
              data-tour={"nav-section-" + section.key}
              aria-current={inSection && section.items.length === 0 ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-[15px] transition ${
                inSection
                  ? "bg-brand-light text-brand font-[600]"
                  : "font-medium text-emphasis hover:bg-white/5 hover:text-primary"
              }`}
            >
              <NavChip tone={section.tone} active={inSection}>
                <Icon size={17} />
              </NavChip>
              <span className="flex-1">{t(section.labelKey)}</span>
              {section.items.length > 0 && (
                <ChevronDown
                  size={15}
                  className={`shrink-0 text-muted transition ${inSection ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              )}
            </Link>
            {inSection && section.items.length > 0 && (
              <div className="mb-1 ml-[1.35rem] mt-0.5 flex flex-col border-l border-default pl-3">
                {section.items.map((it) => {
                  // The overview sub-link is active only on its own page;
                  // the others match their sub-paths too.
                  const active = it.href === section.href ? p === it.href : isActive(it.href)
                  return (
                    <Link
                      key={it.href}
                      href={it.href}
                      onClick={onNavigate}
                      data-tour={"nav-" + it.href.replace(/\//g, "")}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-md px-2 py-1.5 text-sm transition ${
                        active ? "font-[600] text-brand" : "text-secondary hover:bg-white/5 hover:text-primary"
                      }`}
                    >
                      {t(it.labelKey)}
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}

      <div className="mb-1 mt-4 px-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
        {t("nav.groupLearn")}
      </div>
      {LEARN_LINKS.map(({ href, labelKey, Icon, tone }) => {
        const active = isActive(href)
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            data-tour={"nav-" + href.replace(/\//g, "")}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-2 py-1 text-sm transition ${
              active ? "text-brand font-[600]" : "font-medium text-secondary hover:bg-white/5 hover:text-primary"
            }`}
          >
            <NavChip tone={tone} active={active}>
              <Icon size={15} />
            </NavChip>
            {t(labelKey)}
          </Link>
        )
      })}

      {isAdmin && (
        <Link
          href="/admin"
          onClick={onNavigate}
          aria-current={isActive("/admin") ? "page" : undefined}
          className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-[15px] transition ${
            isActive("/admin")
              ? "bg-brand-light text-brand font-[600]"
              : "font-medium text-emphasis hover:bg-white/5 hover:text-primary"
          }`}
        >
          <NavChip tone="emerald" active={isActive("/admin")}>
            <ShieldCheck size={17} />
          </NavChip>
          {t("nav.admin")}
        </Link>
      )}

      <div className="my-1 border-t border-default" />

      {/* "Upcoming (30 days)" used to be a separate drawer trigger here --
          it now lives as an always-visible side panel on the Calendar page
          itself, next to the month grid, so Calendar is a single link. */}

      <button
        onClick={() => openFeedback(onNavigate)}
        data-tour="nav-feedback"
        className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[15px] font-medium text-emphasis transition hover:bg-white/5 hover:text-primary"
      >
        <NavChip tone="slate">
          <MessageSquarePlus size={17} />
        </NavChip>
        {t("nav.feedback")}
      </button>
    </nav>
  )

  return (
    <>
      {/* Mobile top bar (only when the desktop sidebar is hidden) */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-default bg-canvas/95 px-4 py-3 backdrop-blur pt-[calc(env(safe-area-inset-top)+0.75rem)] md:hidden">
        <Link href="/dashboard" className="flex items-center" aria-label="Paycheck Planner home">
          <Logo size="md" />
        </Link>
        <div className="flex items-center gap-1.5">
          {/* Same overflow as the logged-out header, one control worse: this
              row also carries Account, Sign out and the hamburger, so the two
              fixed-width selects pushed the menu button toward the edge on a
              360px screen. Collapsed below sm; unchanged from sm up. */}
          <DisplaySettingsMenu />
          {/* Account + Sign out live right next to the language/currency
              selector (Vince, Aug 27 2026) -- always visible up top instead
              of buried in the nav list below. */}
          <Link
            href="/account"
            data-tour="nav-account"
            aria-label={t("nav.account")}
            title={t("nav.account")}
            aria-current={isActive("/account") ? "page" : undefined}
            className={`rounded-lg p-2 transition ${
              isActive("/account") ? "text-brand" : "text-secondary hover:text-primary"
            }`}
          >
            <Settings size={22} />
          </Link>
          <button
            onClick={signOut}
            data-tour="nav-sign-out"
            aria-label={t("nav.signOut")}
            title={t("nav.signOut")}
            className="rounded-lg p-2 text-secondary transition hover:text-primary"
          >
            <LogOut size={22} />
          </button>
          <button
            onClick={() => setOpen(true)}
            className="-mr-2 p-2 text-secondary"
            aria-label="Open menu"
          >
            <Menu size={26} />
          </button>
        </div>
      </header>

      {/* Top-right widget (desktop only): language/currency selector plus
          Account + Sign out (Vince, Aug 27 2026) -- Account is where people
          manage their payment plan, so it lives somewhere always visible at
          the top of the screen rather than requiring a scroll down the
          sidebar's nav list. */}
      {/* Nov 29 2026: this used to be four separate floating buttons
          (fixed top-4 right-4) with nothing behind them, so on scroll they
          sat on top of page content -- on /pricing they covered the
          Autopilot button. Now it is a full-width bar with its own
          background: still always visible, but content scrolls under it
          instead of colliding with it. Height stays inside the md:pt-20
          clearance app/layout.tsx already gives every logged-in page. */}
      <div className="fixed left-64 right-0 top-0 z-30 hidden h-[72px] items-center justify-end gap-2 border-b border-default bg-canvas/90 px-4 backdrop-blur md:flex">
        <div className="rounded-lg border border-default bg-surface/95 px-2.5 py-2 shadow-lg backdrop-blur">
          <ThemeToggle inline />
        </div>
        <div className="rounded-lg border border-default bg-surface/95 px-2.5 py-2 shadow-lg backdrop-blur">
          <LocaleCurrencySelector inline />
        </div>
        <Link
          href="/account"
          data-tour="nav-account"
          aria-label={t("nav.account")}
          title={t("nav.account")}
          aria-current={isActive("/account") ? "page" : undefined}
          className={`flex items-center justify-center rounded-lg border border-default bg-surface/95 p-2.5 shadow-lg backdrop-blur transition hover:bg-white/5 ${
            isActive("/account") ? "text-brand" : "text-secondary hover:text-primary"
          }`}
        >
          <Settings size={18} />
        </Link>
        <button
          onClick={signOut}
          data-tour="nav-sign-out"
          aria-label={t("nav.signOut")}
          title={t("nav.signOut")}
          className="flex items-center justify-center rounded-lg border border-default bg-surface/95 p-2.5 text-secondary shadow-lg backdrop-blur transition hover:bg-white/5 hover:text-primary"
        >
          <LogOut size={18} />
        </button>
      </div>

      {/* Desktop fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-default bg-surface md:flex">
        <div className="flex items-center border-b border-default px-6 py-5">
          <Link
            href="/dashboard"
            className="flex items-center transition hover:opacity-80"
            aria-label="Paycheck Planner home"
          >
            <Logo size="md" />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto py-4">
          {renderLinks()}
        </div>
      </aside>

      {/* Mobile slide-out drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[80%] flex-col border-r border-default bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-default px-5 py-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
              <Logo size="md" />
              <button
                onClick={() => setOpen(false)}
                className="-mr-2 p-2 text-secondary"
                aria-label="Close menu"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4">
              {renderLinks(() => setOpen(false))}
            </div>
          </aside>
        </div>
      )}

      {/* Jan 2 2027 (audit Phase 1): mobile bottom tab bar -- the five
          destinations one tap away, instead of all 18 links behind the menu
          button. The menu button stays in the top bar for the sub-pages and
          the Learn links. app/layout.tsx pads the content column so nothing
          sits under this bar, and it clears the iPhone home indicator. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-default bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-5">
          {SECTIONS.map((section) => {
            const active = sectionActive(section)
            const { Icon } = section
            return (
              <Link
                key={section.key}
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 px-1 pb-2 pt-2.5 text-[11px] font-semibold transition ${
                  active ? "text-brand" : "text-muted hover:text-primary"
                }`}
              >
                <Icon size={21} aria-hidden="true" />
                {t(section.labelKey)}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Login-time MFA reminder -- dismissible nudge, never blocks navigation.
          Suppressed while the Getting Started checklist is open since that
          already surfaces the same "Secure your account" step. */}
      {mfaReminder && !gsOpen && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+5rem)] right-4 z-50 max-w-xs md:bottom-4 rounded-xl border border-amber-500/30 bg-surface p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-400" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-primary">Secure your account</p>
              <p className="mt-1 text-xs text-muted">
                Add two-factor authentication to protect your financial data. Takes about a
                minute.
              </p>
              <Link
                href="/mfa/setup"
                onClick={dismissMfaReminder}
                className="mt-2 inline-block text-xs font-[600] text-brand hover:underline"
              >
                Set up now →
              </Link>
            </div>
            <button
              onClick={dismissMfaReminder}
              aria-label="Dismiss"
              className="shrink-0 rounded p-0.5 text-muted hover:text-secondary"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <GettingStartedModal
        open={gsOpen}
        firstRun={gsFirstRun}
        onClose={() => setGsOpen(false)}
      />
      <ProductTour />
    </>
  )
}
