"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { withTimeout } from "@/lib/withTimeout";
import { hardSignOut } from "@/lib/signOut";
import MfaSetup from "@/components/MfaSetup";
import BiometricLockToggle from "@/components/BiometricLockToggle";
import NotificationPreferences from "@/components/NotificationPreferences";
import ReferralCard from "@/components/ReferralCard";
import DeleteAccount from "@/components/DeleteAccount";
import SubscriptionCard from "@/components/SubscriptionCard";
import BankConnections from "@/components/BankConnections";
import SectionErrorBoundary from "@/components/SectionErrorBoundary";
import { KeyRound, LogOut, Loader2, Eye, EyeOff } from "lucide-react";

export default function AccountPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Fetched once here and handed down to Subscription/Notifications/Referral/
  // DeleteAccount as props, instead of each of those five sections calling
  // supabase.auth.getUser() independently on mount. That fan-out of
  // simultaneous auth calls is what was leaving this page stuck on
  // "Loading..." (and occasionally unresponsive) in the mobile app --
  // supabase-js serializes auth calls behind an internal lock, and several
  // firing at once in the same WebView could pile up behind it. One call
  // here, bounded by withTimeout so it can't hang the page either.
  const [accountUser, setAccountUser] = useState<{ id: string; email: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await withTimeout(supabase.auth.getUser(), 8000, {
        data: { user: null },
      } as Awaited<ReturnType<typeof supabase.auth.getUser>>);
      if (active && data.user) {
        setAccountUser({ id: data.user.id, email: data.user.email || "" });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function changePassword() {
    setMsg(null);
    if (password.length < 8) {
      setMsg({ kind: "err", text: "Password must be at least 8 characters." });
      return;
    }
    if (password !== confirm) {
      setMsg({ kind: "err", text: "Passwords don't match." });
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMsg({ kind: "err", text: error.message });
        return;
      }
      setPassword("");
      setConfirm("");
      setMsg({ kind: "ok", text: "Password updated." });
    } finally {
      setBusy(false);
    }
  }

  // Bug fix (Aug 18 2026): this used to be `await supabase.auth.signOut();
  // router.push("/login")`. router.push() is a soft, client-side-only
  // navigation -- Next.js's App Router does not re-run the root layout
  // (app/layout.tsx) on it, so the already-mounted Sidebar (rendered back
  // when the user really was logged in) stayed on screen, fully
  // interactive, regardless of whether sign-out itself succeeded. This was
  // very likely the exact mechanism behind the "sign out doesn't sign out"
  // report. See lib/signOut.ts / app/auth/signout/route.ts for the fix: a
  // real top-level POST navigation, which always re-runs the root layout.
  function signOut() {
    hardSignOut();
  }

  return (
    <div className="min-h-screen bg-[#020617] p-6 md:p-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Account & security</h1>
          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-2 rounded-lg border border-gray-700 px-3 py-2 text-sm font-medium text-gray-300 hover:bg-[#1a233a]"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>

        {/* Two-factor */}
        <SectionErrorBoundary label="Two-factor authentication">
          <MfaSetup onVerified={signOut} />
        </SectionErrorBoundary>

        {/* Device-level biometric app lock (native app only) */}
        <SectionErrorBoundary label="App lock">
          <BiometricLockToggle />
        </SectionErrorBoundary>

        {/* Sessions (Jan 2 2027, audit Phase 4) */}
        <div className="rounded-2xl border border-gray-700 bg-[#0f172a] p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <LogOut size={20} className="text-emerald-500" />
            <h2 className="text-lg font-semibold text-white">Signed-in devices</h2>
          </div>
          <p className="mt-2 text-sm text-gray-400">
            You stay signed in on each browser and phone until you sign out there. Lost a phone, or think someone
            else signed in? Sign out everywhere, then change your password below.
          </p>
          <button
            type="button"
            onClick={() => hardSignOut(undefined, { everywhere: true })}
            className="mt-4 rounded-lg border border-gray-700 px-3 py-2 text-sm font-medium text-gray-300 hover:bg-[#1a233a]"
          >
            Sign out of all devices
          </button>
        </div>

        {/* Change password */}
        <div className="rounded-2xl border border-gray-700 bg-[#0f172a] p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <KeyRound size={20} className="text-emerald-500" />
            <h2 className="text-lg font-semibold text-white">Change password</h2>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
                className="w-full rounded-lg border border-gray-700 px-3 py-2 pr-10 text-sm outline-none focus:border-emerald-400 bg-[#0f172a] text-white placeholder:text-gray-500"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-lg border border-gray-700 px-3 py-2 pr-10 text-sm outline-none focus:border-emerald-400 bg-[#0f172a] text-white placeholder:text-gray-500"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          {msg && (
            <p className={`mt-3 text-sm ${msg.kind === "ok" ? "text-emerald-600" : "text-rose-600"}`}>
              {msg.text}
            </p>
          )}
          <button
            type="button"
            onClick={changePassword}
            disabled={busy}
            className="mt-4 flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-sm font-semibold text-black hover:bg-green-600 disabled:opacity-60"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            Update password
          </button>
        </div>

        <SectionErrorBoundary label="Subscription">
          <SubscriptionCard userId={accountUser?.id} />
        </SectionErrorBoundary>

        <SectionErrorBoundary label="Credit card connections">
          <BankConnections />
        </SectionErrorBoundary>

        <SectionErrorBoundary label="Notifications">
          <NotificationPreferences userId={accountUser?.id} />
        </SectionErrorBoundary>

        <SectionErrorBoundary label="Refer & Earn">
          <ReferralCard userId={accountUser?.id} />
        </SectionErrorBoundary>

        <SectionErrorBoundary label="Delete account">
          <DeleteAccount userEmail={accountUser?.email} />
        </SectionErrorBoundary>
      </div>
    </div>
  );
}
