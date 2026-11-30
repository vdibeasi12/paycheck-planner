"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/withTimeout";
import { Bell, Loader2, Check } from "lucide-react";

type Prefs = {
  email_bill_reminders: boolean;
  email_weekly_summary: boolean;
  email_product_updates: boolean;
  email_new_posts: boolean;
  push_bill_reminders: boolean;
  reminder_days_before: number;
  email_payday_reminder: boolean;
  payday_reminder_days_before: number;
  push_payday_reminder: boolean;
  push_debt_reminder: boolean;
  push_savings_milestone: boolean;
  push_inactivity: boolean;
};

const DEFAULTS: Prefs = {
  email_bill_reminders: true,
  email_weekly_summary: false,
  email_product_updates: true,
  email_new_posts: true,
  push_bill_reminders: false,
  reminder_days_before: 3,
  email_payday_reminder: true,
  payday_reminder_days_before: 1,
  push_payday_reminder: false,
  push_debt_reminder: false,
  push_savings_milestone: false,
  push_inactivity: false,
};

// userId/userEmail: pass the already-fetched account values (see
// app/account/page.tsx) to skip this component's own supabase.auth.getUser()
// call. Falls back to fetching them itself when used standalone.
export default function NotificationPreferences({
  userId,
  userEmail,
}: { userId?: string; userEmail?: string } = {}) {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let id = userId;
        if (!id) {
          const { data: auth } = await withTimeout(supabase.auth.getUser(), 8000, {
            data: { user: null },
          } as Awaited<ReturnType<typeof supabase.auth.getUser>>);
          id = auth?.user?.id;
        }
        if (!id) {
          if (active) setPrefs(DEFAULTS);
          return;
        }
        const { data } = await withTimeout(
          supabase
            .from("notification_preferences")
            .select(
              "email_bill_reminders, email_weekly_summary, email_product_updates, email_new_posts, push_bill_reminders, reminder_days_before, email_payday_reminder, payday_reminder_days_before, push_payday_reminder, push_debt_reminder, push_savings_milestone, push_inactivity"
            )
            .eq("user_id", id)
            .maybeSingle(),
          8000,
          { data: null } as any
        );
        if (active) {
          setPrefs(data ? { ...DEFAULTS, ...(data as Partial<Prefs>) } : DEFAULTS);
        }
      } catch {
        // A hiccup loading saved preferences shouldn't leave this card
        // spinning forever -- fall back to defaults so it's still usable.
        if (active) setPrefs(DEFAULTS);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  function update<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    setPrefs((p) => (p ? { ...p, [key]: value } : p));
    setSaved(false);
  }

  async function save() {
    if (!prefs) return;
    setSaving(true);
    setSaved(false);
    try {
      let id = userId;
      let email = userEmail;
      if (!id) {
        const { data: auth } = await supabase.auth.getUser();
        id = auth?.user?.id;
        email = auth?.user?.email ?? undefined;
      }
      if (!id) return;
      const { error } = await supabase
        .from("notification_preferences")
        .upsert(
          { user_id: id, ...prefs, updated_at: new Date().toISOString() },
          { onConflict: "user_id" }
        );

      // blog_subscribers is the list the blog-notify cron actually emails,
      // so keep it in sync with this toggle rather than reading prefs
      // directly -- lets the same table serve both public and account signups.
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (token) {
        if (prefs.email_new_posts) {
          await fetch("/api/blog/subscribe", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + token,
            },
            body: JSON.stringify({ email, source: "account_settings" }),
          });
        } else {
          await fetch("/api/blog/subscribe", {
            method: "DELETE",
            headers: { Authorization: "Bearer " + token },
          });
        }
      }

      if (!error) setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-gray-700 bg-[#0f172a] p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <Bell size={20} className="text-emerald-500" />
        <h2 className="text-lg font-semibold text-white">Notifications</h2>
      </div>
      <p className="mt-1 text-sm text-gray-400">
        Pick what you would like to receive. We will respect these as delivery rolls out.
      </p>

      {prefs === null ? (
        <div className="mt-4 flex items-center gap-2 text-gray-400">
          <Loader2 size={16} className="animate-spin" /> Loading...
        </div>
      ) : (
        <>
          <div className="mt-3 divide-y divide-gray-800">
            <Toggle
              label="Bill due-date reminders (email)"
              desc="Get an email before a bill is due."
              checked={prefs.email_bill_reminders}
              onChange={(v) => update("email_bill_reminders", v)}
            />
            <Toggle
              label="Bill reminders (push)"
              desc="A push notification on your phone."
              checked={prefs.push_bill_reminders}
              onChange={(v) => update("push_bill_reminders", v)}
            />
            <Toggle
              label="Payday reminders (email)"
              desc="Get an email before your next paycheck lands, with what it has to cover and a heads-up 5 days ahead if it looks short."
              checked={prefs.email_payday_reminder}
              onChange={(v) => update("email_payday_reminder", v)}
            />
            <Toggle
              label="Payday reminders (push)"
              desc="A push notification before your next paycheck lands, plus a heads-up 5 days ahead if it looks short."
              checked={prefs.push_payday_reminder}
              onChange={(v) => update("push_payday_reminder", v)}
            />
            <Toggle
              label="Debt payment reminders (push)"
              desc="A push notification before a debt payment is due."
              checked={prefs.push_debt_reminder}
              onChange={(v) => update("push_debt_reminder", v)}
            />
            <Toggle
              label="Milestones (push)"
              desc="A push notification when a savings goal crosses 25/50/75/90/100%, or when you pay a debt down by half or all the way off."
              checked={prefs.push_savings_milestone}
              onChange={(v) => update("push_savings_milestone", v)}
            />
            <Toggle
              label={'"Still there?" nudge (push)'}
              desc="A push notification if you haven't opened the app in 14 days."
              checked={prefs.push_inactivity}
              onChange={(v) => update("push_inactivity", v)}
            />
            <Toggle
              label="Weekly summary (email)"
              desc="Sunday morning: projected Safe to Spend, what's due this week, your Paycheck Shield score, debts and goals."
              checked={prefs.email_weekly_summary}
              onChange={(v) => update("email_weekly_summary", v)}
            />
            <Toggle
              label="Product updates and tips (email)"
              desc="Occasional news and how-tos."
              checked={prefs.email_product_updates}
              onChange={(v) => update("email_product_updates", v)}
            />
            <Toggle
              label="New Financial Hub posts (email)"
              desc="Get notified when a new guide publishes."
              checked={prefs.email_new_posts}
              onChange={(v) => update("email_new_posts", v)}
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <label htmlFor="reminder_days" className="text-sm text-gray-300">
              Remind me this many days before a bill is due
            </label>
            <select
              id="reminder_days"
              value={prefs.reminder_days_before}
              onChange={(e) => update("reminder_days_before", Number(e.target.value))}
              className="rounded-lg border border-gray-700 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
            >
              <option value={1}>1 day</option>
              <option value={3}>3 days</option>
              <option value={5}>5 days</option>
              <option value={7}>7 days</option>
            </select>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <label htmlFor="payday_reminder_days" className="text-sm text-gray-300">
              Remind me this many days before payday
            </label>
            <select
              id="payday_reminder_days"
              value={prefs.payday_reminder_days_before}
              onChange={(e) => update("payday_reminder_days_before", Number(e.target.value))}
              className="rounded-lg border border-gray-700 bg-[#0f172a] px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
            >
              <option value={1}>1 day</option>
              <option value={2}>2 days</option>
              <option value={3}>3 days</option>
            </select>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black hover:bg-emerald-400 disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : null}
              Save preferences
            </button>
            {saved && (
              <span className="flex items-center gap-1 text-sm text-emerald-400">
                <Check size={16} /> Saved
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  desc,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium text-gray-200">{label}</p>
        {desc && <p className="text-xs text-gray-500">{desc}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 flex-shrink-0 rounded-full transition ${
          checked ? "bg-emerald-500" : "bg-gray-600"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  );
}