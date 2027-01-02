import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowRight, BarChart3, Gauge, LineChart, Target, Trophy } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import SummaryCards from "@/app/components/SummaryCards"
import AIInsightPanel from "@/app/components/AIInsightPanel"
import AchievementsStrip from "@/app/components/AchievementsStrip"
import ReferralCard from "@/app/components/ReferralCard"
import PaywallOverlay from "@/app/components/PaywallOverlay"
import InfoHint from "@/app/components/InfoHint"
import DataLoadError from "@/app/components/DataLoadError"
import { newLoadTracker, rowsOrFail, didAnyLoadFail } from "@/lib/dataLoad"
import { canUseAI as planCanUseAI } from "@/lib/permissions"
import { computeNetWorth } from "@/lib/netWorth"

// app/progress/page.tsx
//
// Jan 2 2027 (product audit, Phase 1; Vince approved the five-destination
// navigation). The "Progress" destination: how you are doing over time, as
// opposed to Home's "what can I spend today." The summary cards, AI
// Insights, achievements and the referral card moved here from the bottom
// of the dashboard -- same components, and the net worth / debt progress
// figures are computed exactly as app/dashboard/page.tsx computed them
// (same columns, same lib/netWorth.ts call), so the two can never disagree.

const LINKS = [
  { href: "/goals", label: "Goals", body: "Savings goals and how close you are.", Icon: Target },
  { href: "/money-score", label: "Money Score", body: "A quick check-up on your money habits.", Icon: Gauge },
  { href: "/insights", label: "Insights", body: "Where your money goes each month.", Icon: BarChart3 },
  { href: "/achievements", label: "Achievements", body: "Milestones you have hit so far.", Icon: Trophy },
]

export default async function ProgressPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [profileRes, debtsRes, cashRes, assetsRes] = await Promise.all([
    supabase.from("profiles").select("plan, is_admin").eq("id", user.id).maybeSingle(),
    supabase.from("debts").select("balance, original_balance, minimum_payment").eq("user_id", user.id),
    supabase.from("cash_accounts").select("balance").eq("user_id", user.id),
    supabase.from("assets").select("value").eq("user_id", user.id),
  ])

  const load = newLoadTracker()
  const debts = rowsOrFail(load, "debts", debtsRes)
  const cashRows = rowsOrFail(load, "account balances", cashRes)
  if (didAnyLoadFail(load)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-2xl font-bold text-primary">Progress</h1>
        <DataLoadError missing={load.failed} />
      </div>
    )
  }

  // Same arithmetic as app/dashboard/page.tsx.
  const totalDebt = debts.reduce((sum, d) => sum + (Number(d.balance) || 0), 0)
  const monthlyPayments = debts.reduce((sum, d) => sum + (Number(d.minimum_payment) || 0), 0)
  const withOriginal = debts.filter((d) => d.original_balance != null && Number(d.original_balance) > 0)
  const originalTotal = withOriginal.reduce((sum, d) => sum + (Number(d.original_balance) || 0), 0)
  const paidDown = withOriginal.reduce(
    (sum, d) => sum + ((Number(d.original_balance) || 0) - (Number(d.balance) || 0)),
    0
  )
  const percentPaid = originalTotal > 0 ? Math.max(0, Math.min(100, (paidDown / originalTotal) * 100)) : 0
  const assetRows = Array.isArray(assetsRes.data) ? assetsRes.data : []
  const netWorth = computeNetWorth({
    cashBalances: cashRows.map((r) => r.balance),
    syncedAssetValues: assetRows.map((a) => a.value),
    totalDebt,
  })

  const profile = profileRes.data
  const effectivePlan = profile?.is_admin ? "connected" : profile?.plan || "free"
  const canUseAI = planCanUseAI(effectivePlan)

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex items-center gap-2.5">
        <LineChart size={24} className="text-teal-400" />
        <h1 className="text-2xl font-bold text-primary">Progress</h1>
      </div>

      <SummaryCards
        netWorth={netWorth.netWorth}
        totalDebt={totalDebt}
        monthlyPayments={monthlyPayments}
        percentPaid={percentPaid}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

      <div className="relative overflow-hidden rounded-xl border border-gray-700 bg-[#0f172a] p-6">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">AI Insights</h2>
          <InfoHint
            label="About AI Insights"
            text="A quick AI read on the one thing that matters most this pay period: a payment at risk, a change in your plan, or which debt to tackle first. For anything else -- can I afford this, what's due before payday -- ask the AI Money Assistant, which answers from all of your numbers."
          />
        </div>
        <div className={!canUseAI ? "pointer-events-none opacity-40" : ""}>
          <AIInsightPanel />
          <Link
            href="/ai-chat"
            className="mt-4 inline-flex text-sm font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Ask the AI Money Assistant about your money &rarr;
          </Link>
        </div>
        {!canUseAI && <PaywallOverlay priceId="price_1TO2SSFv1EcTs6LYVswF0AwU" title="Unlock AI Insights" />}
      </div>

      <AchievementsStrip />
      <ReferralCard userId={user.id} />
    </div>
  )
}
