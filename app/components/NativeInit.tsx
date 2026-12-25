"use client"

import { useEffect } from "react"
import { supabase } from "@/lib/supabase/client"
import { isNativeApp } from "@/lib/platform"
import { configureIAP, loginIAPUser, logoutIAPUser } from "@/lib/iap"
import { resolveAppLink, shouldFollowAppLink } from "@/lib/appDeepLink"

/**
 * Mounted once at the app root (see app/layout.tsx). Runs ONLY inside the
 * Capacitor native shell — on the web every effect below is a no-op.
 *
 * Responsibilities:
 *  1. Catch the Google-OAuth deep-link callback that the system browser
 *     hands back to the app, exchange the code for a Supabase session,
 *     close the in-app browser, and route to the dashboard.
 *
 * Capacitor plugins are loaded with dynamic import() so they never enter the
 * web bundle or run during SSR. The native runtime injects window.Capacitor,
 * so these imports only actually execute on device.
 *
 * NOTE (Guideline 4.2 native touches — status bar, splash screen, Android
 * back button — slot into this same effect next. Biometric app lock lives
 * separately in BiometricLock.tsx / lib/biometric.ts, since it only applies
 * to logged-in users and needs its own lifecycle.)
 */
export default function NativeInit() {
  useEffect(() => {
    if (!isNativeApp()) return

    let removeListener: (() => void) | undefined
    let cancelled = false
    // Capacitor's server.url config (the app's whole content) has no path of
    // its own, so a fresh process launch always paints "/" -- the public
    // marketing home page -- first, no matter what triggered the launch.
    // App.addListener("appUrlOpen", ...) only catches the deep link if the
    // app process was ALREADY running when Google handed control back (a
    // warm return). If Android killed the app in the background while the
    // user was still in the system browser -- common on stricter OEM
    // battery managers, and easy to hit if the account picker takes more
    // than a few seconds -- completing sign-in launches the app fresh via
    // the same intent-filter, and that's a cold start: the listener isn't
    // registered yet when the OS delivers the URL, so it's missed entirely.
    // The user lands on the home page, and only the *next* click into the
    // app is what they experience as "hits the main page then refreshes."
    // App.getLaunchUrl() is Capacitor's way to retrieve that missed cold-
    // start URL -- checked once below, in addition to the live listener.
    let handledUrl: string | null = null

    ;(async () => {
      const { App } = await import("@capacitor/app")
      const { Browser } = await import("@capacitor/browser")

      const handleAuthUrl = async (url: string | undefined | null) => {
        // Expect: com.dibeasi.paycheckplanner://auth-callback?code=XXXX
        if (!url || !url.includes("auth-callback")) return
        if (handledUrl === url) return
        handledUrl = url

        // Where we land once the callback is handled. Defaults to bouncing
        // back to login -- only a genuinely successful token exchange below
        // sends the user into the app. Previously this always went to
        // /dashboard even when the exchange failed or Google reported an
        // error, silently swallowing the failure instead of showing it.
        let destination = "/login"

        try {
          const parsed = new URL(url)
          const code = parsed.searchParams.get("code")
          const errorDescription = parsed.searchParams.get("error_description")

          if (errorDescription) {
            console.error("OAuth callback error:", errorDescription)
            destination = `/login?message=${encodeURIComponent(errorDescription)}`
          } else if (code) {
            // PKCE: the code verifier is in storage from signInWithOAuth,
            // because this is the same persistent webview context.
            const { error } = await supabase.auth.exchangeCodeForSession(code)
            if (error) {
              console.error("exchangeCodeForSession failed:", error.message)
              destination = `/login?message=${encodeURIComponent(error.message)}`
            } else {
              // MFA security fix (QA, Aug 15 2026): this native Google path
              // used to send every successful exchange straight to
              // /dashboard, bypassing MFA entirely -- the web password login
              // (app/login/page.tsx) and web Google login
              // (app/auth/callback/route.ts) both already check for a
              // verified factor and route through /mfa first. Do the same
              // check here so Android Google sign-in can't skip the second
              // factor.
              const { data: factors } = await supabase.auth.mfa.listFactors()
              const hasVerifiedFactor = !!factors?.totp?.some((f) => f.status === "verified")
              destination = hasVerifiedFactor
                ? `/mfa?redirectTo=${encodeURIComponent("/dashboard")}`
                : "/dashboard"
            }
          }
        } catch (e) {
          console.error("Failed to handle auth deep link:", e)
        } finally {
          // Close the system browser tab and continue into the app. On a
          // cold start there's no browser tab layered on top to close --
          // this just no-ops.
          try {
            await Browser.close()
          } catch {
            /* browser may already be closed, or never opened (cold start) */
          }
          // Hard navigation, NOT router.push(). exchangeCodeForSession above
          // just set the session cookie, but the app's root layout (Sidebar,
          // BiometricLock, the logged-out marketing header) was server-
          // rendered back when /login (or, on a cold start, "/") first
          // loaded, before that cookie existed. router.push() reuses that
          // already-mounted layout instead of re-running it against the
          // now-current cookies, so a successful Google sign-in looked stuck
          // loading / never actually let the user into the app. A full
          // navigation forces the whole server component tree to re-run,
          // the same way the email/password and MFA-verify flows already do
          // (see login/page.tsx, which uses window.location.href for
          // exactly this reason).
          window.location.href = destination
        }
      }

      // Dec 25 2026: "open this screen" links, e.g.
      // com.dibeasi.paycheckplanner://open/challenge (an App Store In-App
      // Event needs one). Entirely separate from the auth callback above:
      // resolveAppLink() returns null for anything that is not an open link
      // to a screen on its fixed list (see lib/appDeepLink.ts), and
      // handleAuthUrl ignores anything that is not the auth callback, so each
      // URL is acted on by at most one of the two.
      //
      // sessionStorage, not a variable: the shell loads this app from a
      // remote URL, so every full page load re-runs this effect and reads the
      // same launch URL back. The marker has to outlive the page (so we do
      // not drag the user back to the event screen on every later load) but
      // not the process (so the next launch from an event works) -- which is
      // exactly sessionStorage's lifetime in the webview.
      const FOLLOWED_KEY = "pp:app-link-followed"
      const handleAppLink = (url: string | undefined | null, source: "open" | "launch") => {
        const destination = resolveAppLink(url)
        if (!url || !destination) return
        let alreadyFollowed: string | null = null
        try {
          alreadyFollowed = window.sessionStorage.getItem(FOLLOWED_KEY)
        } catch {
          /* storage unavailable: fall through and treat as not yet followed */
        }
        const follow = shouldFollowAppLink({
          source,
          url,
          destination,
          currentPath: window.location.pathname,
          alreadyFollowed,
        })
        try {
          window.sessionStorage.setItem(FOLLOWED_KEY, url)
        } catch {
          /* see above */
        }
        if (!follow) return
        // Hard navigation for the same reason as the auth callback above: on
        // a cold start the root layout has only just rendered "/", and a
        // protected destination needs middleware to run (it sends a
        // signed-out user to /login) rather than a client-side route change.
        window.location.href = destination
      }

      const handle = await App.addListener("appUrlOpen", ({ url }) => {
        handleAuthUrl(url)
        handleAppLink(url, "open")
      })

      if (cancelled) {
        handle.remove()
      } else {
        removeListener = () => handle.remove()
      }

      // Cold-start check -- see the comment above. Safe to run alongside
      // the listener registration above; handleAuthUrl no-ops on anything
      // that isn't the auth callback, and handledUrl above prevents this
      // from double-processing a URL the listener also caught.
      try {
        const launch = await App.getLaunchUrl()
        if (!cancelled && launch?.url) {
          handleAuthUrl(launch.url)
          handleAppLink(launch.url, "launch")
        }
      } catch {
        /* getLaunchUrl isn't available on every platform/version; the live
           listener above still covers the warm-return case either way */
      }
    })()

    return () => {
      cancelled = true
      removeListener?.()
    }
  }, [])

  // Status bar setup (Vince, Aug 27 2026): @capacitor/status-bar has been a
  // dependency since the app was scaffolded (see package.json) but was never
  // actually called anywhere -- the app has been running on each platform's
  // default status-bar behavior this whole time. That default overlays the
  // webview with a translucent status bar. Harmless on our own pages (we
  // never render anything at literal y=0), but Plaid Link's own
  // connect/reconnect screen is a full-screen overlay whose internal layout
  // we don't control -- it's Plaid's hosted content, not ours -- and its own
  // top bar (back/close, search for another institution) was landing right
  // under that overlapping status bar: present and rendered, just physically
  // covered by system chrome and untappable, with no way to scroll past it.
  // Turning overlay off pins the entire webview -- and anything full-screen
  // inside it, including third-party overlays like Plaid's -- below the
  // status bar instead of underneath it.
  useEffect(() => {
    if (!isNativeApp()) return
    ;(async () => {
      try {
        const { StatusBar, Style } = await import("@capacitor/status-bar")
        await StatusBar.setOverlaysWebView({ overlay: false })
        await StatusBar.setStyle({ style: Style.Dark }) // light icons, for our dark theme
        await StatusBar.setBackgroundColor({ color: "#020617" }) // Android only; iOS no-ops
      } catch {
        /* status bar plugin unavailable on this platform/version -- no-op */
      }
    })()
  }, [])

  // RevenueCat / StoreKit (iOS only -- see lib/iap.ts). Configure the SDK once
  // at launch, then keep its identity in lock-step with the Supabase session:
  // log in on sign-in (including an already-warm session at cold start) and
  // log out on sign-out, so a purchase always attributes to the right
  // account and a shared/reset device never inherits the previous user's
  // entitlements. Mirrors the Guideline 3.1.1 requirement that paid content
  // unlocked in-app go through Apple's IAP, now for real instead of the
  // previous "hide the button from iOS" approach.
  useEffect(() => {
    if (!isNativeApp()) return

    let cancelled = false

    ;(async () => {
      try {
        await configureIAP()
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!cancelled && user) {
          await loginIAPUser(user.id)
        }
      } catch (err) {
        console.error("IAP init failed:", err)
      }
    })()

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_IN" && session?.user) {
          loginIAPUser(session.user.id).catch((err) =>
            console.error("loginIAPUser failed:", err)
          )
        } else if (event === "SIGNED_OUT") {
          logoutIAPUser().catch((err) =>
            console.error("logoutIAPUser failed:", err)
          )
        }
      }
    )

    return () => {
      cancelled = true
      authListener.subscription.unsubscribe()
    }
  }, [])

  return null
}
