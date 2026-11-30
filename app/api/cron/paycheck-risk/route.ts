import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { resend } from "@/lib/email"
import { formatCurrency } from "@/lib/i18n/formatCurrency"
import { occurrencesInMonth, type Frequency } from "@/lib/schedule"
import { sendPushToUser } from "@/lib/push"
import { reminderUnsubLinks } from "@/lib/emailFooter"
import { CRON_MAX_RESULT_ROWS, fetchAllRows, forEachWithBudget } from "@/lib/cronBatch"
import { loadPlanInputs, buildPaydayBrief, shortDateLabel } from "@/lib/paydayBrief"

// Nov 30 2026 (Phase 3 of the product audit). A heads-up a few days BEFORE
// a paycheck that is projected to come up short -- the bills and debt
// payments due between it and the next paycheck add up to more than the
// user will have. Paycheck Shield shows this in the app; this makes sure the
// user hears about it while there is still time to move a payment or set
// money aside, not after something bounces.
//
// No new settings and no database change (Vince's call): it rides on the
// existing payday reminder switches (email_payday_reminder /
// push_payday_reminder) and their unsubscribe link, since it is a message
// about an upcoming payday. It fires on exactly one day per paycheck --
// DAYS_BEFORE days ahead, the same exact-day pattern as the bill, debt and
// payday reminders -- so it needs no "already sent" bookkeeping.
//
// The numbers come from lib/paydayBrief.ts, the same Safe to Spend pipeline
// the app uses, and every message says "projected".

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Bare literal, not an imported constant -- Next.js reads route-segment
// config by static analysis, so an import can silently fall back to the
// platform default. See the note at the top of lib/cronBatch.ts.
export const maxDuration = 300

const DAYS_BEFORE = 5

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://paycheckplanner.ai"

function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY as string
  return createClient(url, key, { auth: { persistSession: false } })
}

function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function escapeHtml(s: any): string {
  return (s == null ? "" : String(s))
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.get("authorization") || ""
  if (!secret || auth !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const from = process.env.EMAIL_FROM
  const db = adminDb()
  const startedAt = Date.now()

  const {
    rows: prefs,
    error: prefsErr,
    truncated,
  } = await fetchAllRows<any>("paycheck-risk", (rangeFrom, rangeTo) =>
    db
      .from("notification_preferences")
      .select("user_id, email_payday_reminder, push_payday_reminder, unsubscribe_token")
      .or("email_payday_reminder.eq.true,push_payday_reminder.eq.true")
      .order("user_id", { ascending: true })
      .range(rangeFrom, rangeTo)
  )
  if (prefsErr) {
    return NextResponse.json({ error: (prefsErr as any)?.message || "Could not load preferences" }, { status: 500 })
  }

  const now = new Date()
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAYS_BEFORE)
  const targetISO = toISODate(target)

  let emailSent = 0
  let pushSent = 0
  let warned = 0
  const results: Array<{ user_id: string; payday: boolean; short: boolean; emailed: boolean; pushed: boolean }> = []

  // Serial: this loop sends email. See forEachWithBudget.
  const budget = await forEachWithBudget(prefs, async (pref: any) => {
    const { data: incomes } = await db
      .from("income")
      .select("amount, frequency, next_pay_date")
      .eq("user_id", pref.user_id)
    const paydayOnTarget = (incomes || []).some((inc: any) => {
      if (!inc.next_pay_date || !inc.frequency) return false
      return occurrencesInMonth(inc.next_pay_date, inc.frequency as Frequency, target.getFullYear(), target.getMonth()).includes(
        targetISO
      )
    })
    if (!paydayOnTarget) {
      results.push({ user_id: pref.user_id, payday: false, short: false, emailed: false, pushed: false })
      return
    }

    const inputs = await loadPlanInputs(db, pref.user_id)
    const brief = inputs ? buildPaydayBrief(inputs, target) : null
    if (!brief || !brief.shortfall) {
      results.push({ user_id: pref.user_id, payday: true, short: false, emailed: false, pushed: false })
      return
    }
    warned++

    const paydayLabel = shortDateLabel(brief.paydayISO)
    const nextLabel = shortDateLabel(brief.nextPaycheckISO)

    let pushed = false
    if (pref.push_payday_reminder) {
      const r = await sendPushToUser(pref.user_id, {
        title: "Heads up: your " + paydayLabel + " paycheck looks short",
        body:
          "Projected to come up $" +
          Math.round(brief.shortBy).toLocaleString("en-US") +
          " short before " +
          nextLabel +
          ". Open Paycheck Shield to see what's due and your options.",
      })
      pushed = r.sent > 0
      if (pushed) pushSent++
    }

    let emailed = false
    if (from && pref.email_payday_reminder) {
      const { data: profile } = await db
        .from("profiles")
        .select("email, full_name, locale, display_currency")
        .eq("id", pref.user_id)
        .single()
      const to = profile && profile.email ? String(profile.email) : ""
      if (to) {
        const name = profile && profile.full_name ? String(profile.full_name) : "there"
        const money = (n: number) =>
          formatCurrency(n, (profile as any)?.display_currency || "USD", (profile as any)?.locale || "en-US")
        const unsubUrl =
          APP_URL + "/api/notifications/unsubscribe?type=payday&token=" + encodeURIComponent(pref.unsubscribe_token)
        const allUrl =
          APP_URL + "/api/notifications/unsubscribe?type=all&token=" + encodeURIComponent(pref.unsubscribe_token)
        const html =
          '<div style="font-family:Arial,Helvetica,sans-serif;color:#e5e7eb;background:#0b1220;padding:24px;border-radius:12px;">' +
          '<h2 style="margin:0 0 8px;color:#f87171;">Your ' +
          escapeHtml(paydayLabel) +
          " paycheck looks short</h2>" +
          "<p>Hi " +
          escapeHtml(name) +
          ", the bills and debt payments due between your " +
          escapeHtml(paydayLabel) +
          " and " +
          escapeHtml(nextLabel) +
          " paychecks add up to more than you're projected to have.</p>" +
          '<table style="border-collapse:collapse;width:100%;max-width:420px;"><tbody>' +
          '<tr><td style="padding:6px 12px;border-bottom:1px solid #1f2937;color:#e5e7eb;">Due before ' +
          escapeHtml(nextLabel) +
          '</td><td style="padding:6px 12px;border-bottom:1px solid #1f2937;text-align:right;color:#e5e7eb;">' +
          money(brief.dueBeforeNext) +
          "</td></tr>" +
          '<tr><td style="padding:6px 12px;border-bottom:1px solid #1f2937;color:#e5e7eb;">Projected to come up short by</td><td style="padding:6px 12px;border-bottom:1px solid #1f2937;text-align:right;color:#f87171;">' +
          money(brief.shortBy) +
          "</td></tr>" +
          "</tbody></table>" +
          "<p>You still have " +
          DAYS_BEFORE +
          " days. Moving a due date, setting money aside now, or skipping an extra payment this cycle can close the gap.</p>" +
          '<p style="margin-top:20px;"><a style="color:#34d399;" href="' +
          APP_URL +
          '/paycheck-shield">Open Paycheck Shield</a></p>' +
          '<p style="margin-top:8px;font-size:12px;color:#9ca3af;">Projected from the bills, debts and balances you entered in Paycheck Planner. This message comes with your payday reminders.</p>' +
          reminderUnsubLinks(unsubUrl, allUrl) +
          "</div>"
        const r = await resend.emails.send({
          from,
          to,
          subject: "Heads up: your " + paydayLabel + " paycheck looks short",
          html,
        })
        emailed = !(r && (r as any).error)
        if (emailed) emailSent++
      }
    }

    results.push({ user_id: pref.user_id, payday: true, short: true, emailed, pushed })
  }, { startedAt, label: "paycheck-risk" })

  return NextResponse.json({
    ok: budget.skipped === 0 && !truncated,
    targetDate: targetISO,
    eligible: prefs.length,
    processed: budget.processed,
    skipped: budget.skipped,
    failed: budget.failed,
    rowsTruncated: truncated,
    warned,
    emailSent,
    pushSent,
    results: results.slice(0, CRON_MAX_RESULT_ROWS),
    resultsTruncated: results.length > CRON_MAX_RESULT_ROWS,
    elapsedMs: Date.now() - startedAt,
  })
}
