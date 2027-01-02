import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowRight, CalendarClock, Receipt, TrendingDown } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import DebtList from "@/app/components/DebtList"
import DebtAnalytics from "@/app/components/DebtAnalytics"
import DebtStrategyRace from "@/app/components/DebtStrategyRace"
import DashboardCharts from "@/app/components/DashboardCharts"
import PaywallOverlay from "@/app/components/PaywallOverlay"
import InfoHint from "@/app/components/InfoHint"
import DataLoadError from "@/app/components/DataLoadError"
import { newLoadTracker, rowsOrFail, didAnyLoadFail } from "@/lib/dataLoad"
import {
  canUseCharts as planCanUseCharts,
  canUseSnowball as planCanUseSnowball,
  canUseAdvancedAnalytics,
} from "@/lib/permissions"

// app/debt/page.tsx
//
// Jan 2 2027 (product audit, Phase 1; Vince approved the five-destination
// navigation). The "Debt" destination. Debt used to be spread over four
// places -- Bills & Debts, Payoff Plan, Debt Analytics, and the debt list,
// charts and Snowball & Avalanche at the bottom of the dashboard. The
// dashboard blocks moved here unchanged (same components, same props, same
// plan gates as app/dashboard/page.tsx had), and this page links to the
// other three. Nothing is calculated here that the dashboard did not
// already calculate.

const LINKS = [
  { href: "/amortization", label: "Payoff Plan", body: "Your debt-free date, and what extra payments change.", Icon: CalendarClock },
  { href: "/bills-debts", label: "Bills & Debts", body: "Add, edit and mark payments paid.", Icon: Receipt },
]

export default async function DebtPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [profileRes, debtsRes] = await Promise.all([
    supabase.from("profiles").select("plan, is_admin").eq("id", user.id).maybeSingle(),
    supabase.from("debts").select("*").eq("user_id", user.id),
  ])

  const load = newLoadTracker()
  const debts = rowsOrFail(load, "debts", debtsRes)
  if (didAnyLoadFail(load)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-2xl font-bold text-primary">Debt</h1>
        <DataLoadError missing={load.failed} />
      </div>
    )
  }

  const profile = profileRes.data
  const plan = profile?.plan || "free"
  // Admins act as the top (connected) tier -- same rule as the dashboard.
  const effectivePlan = profile?.is_admin ? "connected" : plan
  const canUseCharts = planCanUseCharts(effectivePlan)
  const canUseSnowball = planCanUseSnowball(effectivePlan)

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex items-center gap-2.5">
        <TrendingDown size={24} className="text-indigo-400" />
        <h1 className="text-2xl font-bold text-primary">Debt</h1>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {LINKS.map(({ href, label, body, Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-xl border border-default bg-surface p-4 transition hover:border-emerald-500/50"
          >
            <span className="flex items-center gap-2 font-semibold text-primary">
              <Icon size={18} className="text-emerald-400" />
              {label}
              <ArrowRight size={14} className="ml-auto text-muted transition group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1 block text-sm text-muted">{body}</span>
          </Link>
        ))}
      </div>

      <DebtList debts={debts} />

      <div className="relative overflow-hidden rounded-xl border border-gray-700 bg-[#0f172a] p-6">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">Charts</h2>
          <InfoHint
            label="About Charts"
            text="Visual breakdowns of your balances and payoff trajectory over time. Included with Momentum and Accelerate."
          />
        </div>
        <div className={!canUseCharts ? "pointer-events-none opacity-40" : ""}>
          <DashboardCharts debts={debts} />
        </div>
        {!canUseCharts && (
          <PaywallOverlay
            priceId="price_1TO2RmFv1EcTs6LYp5OOlvOK"
            title="Unlock Charts"
            description="Upgrade to Momentum to access charts."
          />
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-gray-700 bg-[#0f172a] p-6">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">Snowball &amp; Avalanche</h2>
          <InfoHint
            label="About Snowball & Avalanche"
            text="Compares two payoff strategies - Snowball (smallest balance first) vs Avalanche (highest interest first) - so you can see which clears your debt faster."
          />
        </div>
        <div className={!canUseSnowball ? "pointer-events-none opacity-40" : ""}>
          <DebtStrategyRace plan={effectivePlan} debts={debts} />
        </div>
        {!canUseSnowball && (
          <PaywallOverlay
            priceId="price_1TO2SSFv1EcTs6LYVswF0AwU"
            title="Unlock Debt Strategies"
            description="Accelerate adds payoff strategies and detailed debt analytics."
          />
        )}
      </div>

      {/* Jan 2 2027 (audit Phase 4, R10): Debt Analytics moved here from its
          own page. Shown only on plans that include it -- free and Momentum
          users already see the one Accelerate prompt just above, so there is
          no second locked panel for the same upgrade. */}
      {canUseAdvancedAnalytics(effectivePlan) && (
        <section id="analytics" className="scroll-mt-20">
          <DebtAnalytics />
        </section>
      )}
    </div>
  )
}
