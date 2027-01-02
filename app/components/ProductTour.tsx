"use client"

import { useEffect, useRef } from "react"
import { driver } from "driver.js"
import "driver.js/dist/driver.css"
import { isNativeApp } from "@/lib/platform"

type TourStep = { element?: string; title: string; description: string }

// REBUILT (Sep 11 2026, Vince: "take a quick tour doesn't work anymore, it
// should go down the list"). Two things were wrong.
//
// 1. Two steps pointed at elements that no longer exist. The separate Bills
//    and Debts pages were merged into one Bills & Debts page, so
//    [data-tour="nav-bills"] and [data-tour="nav-debts"] match nothing --
//    and runTour() below silently DROPS any step whose element is missing
//    (so the tour can't crash on a hidden nav item). Silent dropping is the
//    right behavior and also the reason this rotted invisibly: nothing ever
//    complained, the tour just quietly got shorter.
//
// 2. The order had drifted badly from the sidebar. It opened on Account and
//    Sign out, jumped to the dashboard, then to Calendar, Debts, Payoff Plan,
//    Bills -- nothing like the top-to-bottom list a person is looking at.
//
// REVISED again same day (Vince: "it should start from top to bottom so it
// doesn't bounce around"). Getting Started renders ABOVE Dashboard in the
// sidebar, so putting its step near the end sent the highlight from the
// bottom of the nav back up to the top. The order is now literally the order
// things appear down the screen: Getting Started, then Sidebar.tsx's LINKS
// top to bottom, then Feedback at the foot of the nav, and only then the
// top-right Account/Sign out widget, which is a separate cluster. Safe to Spend, Survival Mode and
// Bills & Debts are covered for the first time -- Safe to Spend is the page
// people open most and the old tour never mentioned it at all.
//
// If a nav item is added to Sidebar.tsx, add it here in the same position.
// The selector is generated there as "nav-" + href with slashes stripped, so
// /plan-drift is [data-tour="nav-plan-drift"]. Admin is deliberately
// excluded -- admin-only, and it carries no data-tour attribute.
// Jan 2 2027 (audit Phase 1): rewritten for the five-destination sidebar.
// Sub-pages only show under the destination you are in, so the tour points
// at the five destination headers ([data-tour="nav-section-<key>"], set in
// Sidebar.tsx) and names what lives inside each one.
const STEPS: TourStep[] = [
  { title: "Welcome to Paycheck Planner", description: "Here's a quick tour of where everything lives. It takes about a minute." },
  { element: '[data-tour="nav-getting-started"]', title: "Getting Started checklist", description: "Reopen this anytime to see what's left to set up -- and to replay this tour." },
  { element: '[data-tour="nav-section-home"]', title: "Home", description: "What's safe to spend today, anything that needs your attention, and what's coming up. Safe to Spend and your Calendar live here." },
  { element: '[data-tour="nav-section-paychecks"]', title: "Paychecks", description: "Paycheck Shield shows whether each upcoming paycheck covers its bills. Your income, bills & debts, Plan Autopilot and Plan Drift live here too." },
  { element: '[data-tour="nav-section-debt"]', title: "Debt", description: "Every debt in one place: your Payoff Plan and debt-free date, Snowball vs Avalanche, charts and analytics." },
  { element: '[data-tour="nav-section-progress"]', title: "Progress", description: "Net worth, debt paid off, goals, your Money Score, insights and achievements." },
  { element: '[data-tour="nav-section-profile"]', title: "Profile & settings", description: "Manage your plan, security (2FA), notifications, bank connections and your data." },
  { element: '[data-tour="nav-blog"]', title: "Learn", description: "Articles, free calculators, the 30-Day Challenge and short University lessons." },
  { element: '[data-tour="nav-feedback"]', title: "Send feedback", description: "Tell us what's working, or a feature you'd like to see next." },
  { title: "AI Money Assistant", description: "Tap the green chat button in the corner of any page to ask \"can I afford this?\" or \"what's due before payday?\" and get answers from your own numbers. Included with Accelerate and Autopilot." },
  { title: "You're all set", description: "Add your income and bills to see what's safe to spend. You can reopen this tour anytime from Getting Started." },
]
export default function ProductTour() {
  const running = useRef(false)

  useEffect(() => {
    function runTour() {
      if (running.current) return
      running.current = true

      // Below the sidebar's own mobile breakpoint (see Sidebar.tsx's
      // md:hidden/md:flex split) there's no persistently-visible sidebar to
      // highlight, and there isn't room on screen for a popover pinned to a
      // corner near a nav item -- it was landing off in the top right with
      // no way to comfortably read it or reach Next. The native app is
      // always this narrow. Drop the `element` on every step in that case:
      // driver.js already renders a centered, un-highlighted popover for
      // steps with no element (that's how the Welcome/You're-all-set steps
      // above already work), so this just reuses that existing behavior for
      // every step instead of highlighting the sidebar.
      const mobile = isNativeApp() || window.innerWidth < 768

      // CRITICAL FIX (Sep 11 2026, Vince: "the sign out tour is not pointing
      // to the sign out it's showing on the opposite side of the screen").
      //
      // Sidebar.tsx renders Account and Sign out TWICE -- once in the mobile
      // header and again in the desktop top-right widget -- so
      // [data-tour="nav-sign-out"] matches two elements. document.querySelector
      // returns the FIRST, which on a desktop screen is the mobile copy sitting
      // at display:none. driver.js was then asked to highlight a zero-size
      // hidden node, so the popover had nothing to anchor to and landed on the
      // wrong side of the screen.
      //
      // Resolving to the first VISIBLE match fixes that one step and immunizes
      // every other step against the same duplicate-render trap, which is easy
      // to reintroduce any time a control is rendered once per breakpoint.
      // Note offsetParent is NOT usable here: it is null for position:fixed
      // elements, and the desktop widget is fixed.
      function firstVisible(selector: string): HTMLElement | null {
        for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
          const r = el.getBoundingClientRect()
          if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden") return el
        }
        return null
      }

      const steps = STEPS.map((s) => ({
        step: s,
        el: !mobile && s.element ? firstVisible(s.element) : null,
      }))
        .filter(({ step, el }) => mobile || !step.element || el)
        .map(({ step, el }) => ({
          element: mobile ? undefined : el ?? undefined,
          popover: { title: step.title, description: step.description },
        }))

      const d = driver({
        showProgress: true,
        allowClose: true,
        nextBtnText: "Next",
        prevBtnText: "Back",
        doneBtnText: "Done",
        steps,
        onDestroyed: () => {
          running.current = false
          const url = new URL(window.location.href)
          url.searchParams.delete("tour")
          window.history.replaceState({}, "", url.toString())
        },
      })
      d.drive()
    }

    const onStart = () => runTour()
    window.addEventListener("pp:start-tour", onStart)

    let t: ReturnType<typeof setTimeout> | undefined
    if (new URLSearchParams(window.location.search).get("tour") === "1") {
      t = setTimeout(runTour, 400)
    }

    return () => {
      window.removeEventListener("pp:start-tour", onStart)
      if (t) clearTimeout(t)
    }
  }, [])

  return null
}