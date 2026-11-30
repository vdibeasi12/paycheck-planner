import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { resend } from "@/lib/email"
import { formatCurrency } from "@/lib/i18n/formatCurrency"
import { reminderUnsubLinks } from "@/lib/emailFooter"
import { CRON_MAX_RESULT_ROWS, fetchAllRows, forEachWithBudget } from "@/lib/cronBatch"
import { loadPlanInputs } from "@/lib/paydayBrief"
import { buildWeeklySummary, weeklySummaryHtml, weeklySummarySubject } from "@/lib/weeklySummary"

// Nov 30 2026 (Phase 4 of the product audit). The weekly progress email
// behind the existing "Weekly summary (email)" switch
// (notification_preferences.email_weekly_summary), which until now nothing
// sent. Weekly, to match what the switch already promises; no new setting
// and no database change. Runs once a week (Sunday morning, see
// vercel.json), so it needs no "already sent" bookkeeping, the same as the
// other scheduled reminders.
//
// Content and numbers: lib/weeklySummary.ts (the app's own engines; every
// projected figure says so).

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Bare literal, not an imported constant -- Next.js reads route-segment
// config by static analysis, so an import can silently fall back to the
// platform default. See the note at the top of lib/cronBatch.ts.
export const maxDuration = 300

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://paycheckplanner.ai"

function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY as string
  return createClient(url, key, { auth: { persistSession: false } })
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.get("authorization") || ""
  if (!secret || auth !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const from = process.env.EMAIL_FROM
  if (!from) {
    return NextResponse.json({ error: "EMAIL_FROM is not set" }, { status: 500 })
  }
  const db = adminDb()
  const startedAt = Date.now()

  const {
    rows: prefs,
    error: prefsErr,
    truncated,
  } = await fetchAllRows<any>("weekly-summary", (rangeFrom, rangeTo) =>
    db
      .from("notification_preferences")
      .select("user_id, email_weekly_summary, unsubscribe_token")
      .eq("email_weekly_summary", true)
      .order("user_id", { ascending: true })
      .range(rangeFrom, rangeTo)
  )
  if (prefsErr) {
    return NextResponse.json({ error: (prefsErr as any)?.message || "Could not load preferences" }, { status: 500 })
  }

  const today = new Date()
  let emailSent = 0
  let noPlan = 0
  const results: Array<{ user_id: string; sent: boolean; reason?: string }> = []

  // Serial: this loop sends email. See forEachWithBudget.
  const budget = await forEachWithBudget(prefs, async (pref: any) => {
    const { data: profile } = await db
      .from("profiles")
      .select("email, full_name, locale, display_currency, plan, is_admin")
      .eq("id", pref.user_id)
      .single()
    const to = profile && profile.email ? String(profile.email) : ""
    if (!to) {
      results.push({ user_id: pref.user_id, sent: false, reason: "no email" })
      return
    }

    const inputs = await loadPlanInputs(db, pref.user_id)
    const plan = (profile as any)?.is_admin ? "connected" : String((profile as any)?.plan || "free")
    const summary = inputs ? buildWeeklySummary(inputs, today, plan) : null
    if (!summary) {
      // No income or pay date yet: there is no plan to summarize, and an
      // email full of zeros would read like an answer. Skip this week.
      noPlan++
      results.push({ user_id: pref.user_id, sent: false, reason: inputs ? "no plan yet" : "load failed" })
      return
    }

    const money = (n: number) =>
      formatCurrency(n, (profile as any)?.display_currency || "USD", (profile as any)?.locale || "en-US")
    const unsubUrl =
      APP_URL + "/api/notifications/unsubscribe?type=weekly&token=" + encodeURIComponent(pref.unsubscribe_token)
    const allUrl = APP_URL + "/api/notifications/unsubscribe?type=all&token=" + encodeURIComponent(pref.unsubscribe_token)
    const html = weeklySummaryHtml(summary, {
      name: profile && profile.full_name ? String(profile.full_name) : "there",
      appUrl: APP_URL,
      money,
      footer: reminderUnsubLinks(unsubUrl, allUrl),
    })

    const r = await resend.emails.send({ from, to, subject: weeklySummarySubject(summary, money), html })
    const sent = !(r && (r as any).error)
    if (sent) emailSent++
    results.push({ user_id: pref.user_id, sent })
  }, { startedAt, label: "weekly-summary" })

  return NextResponse.json({
    ok: budget.skipped === 0 && !truncated,
    eligible: prefs.length,
    processed: budget.processed,
    skipped: budget.skipped,
    failed: budget.failed,
    rowsTruncated: truncated,
    noPlan,
    emailSent,
    results: results.slice(0, CRON_MAX_RESULT_ROWS),
    resultsTruncated: results.length > CRON_MAX_RESULT_ROWS,
    elapsedMs: Date.now() - startedAt,
  })
}
