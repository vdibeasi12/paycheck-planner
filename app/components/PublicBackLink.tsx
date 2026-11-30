"use client"

// app/components/PublicBackLink.tsx
//
// Nov 30 2026 (Vince). A "Back" link at the top of every public page a
// logged-out visitor can reach from the new top tabs (Features, Pricing,
// Calculators, Financial Hub, ...). It goes to the page they came from on
// this site; if they landed on this page directly (a search result, a shared
// link, a new tab), there is no "previous page" on the site, so it goes to
// the homepage instead of sending them back out to Google.
//
// How "came from this site" is known: a small list of the paths visited in
// this tab, kept in sessionStorage (per tab, gone when the tab closes).
// A visit that did not come from this site starts the list over.
//
// Not shown on the homepage, or on pages that already have their own back
// link at the top, so there are never two: a blog post ("Back to Financial
// Hub"), a single calculator ("All calculators"), a comparison ("All
// comparisons"), the salary and debt pages ("All salary budgets" / "All debt
// payoff plans"), University courses and lessons.

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"

const KEY = "pp_public_trail"
const MAX = 30

const HIDDEN_EXACT = new Set(["/", "/mfa", "/best-budgeting-apps-paycheck-to-paycheck"])
const HIDDEN_PREFIXES = ["/blog/", "/university/", "/auth/", "/calculators/", "/compare/"]
// app/[pseoSlug]: "budget-on-<amount>-salary" and "payoff-plan-for-<amount>-in-debt".
const PSEO = /^\/(budget-on-[^/]+-salary|payoff-plan-for-[^/]+-in-debt)$/

function hiddenOn(path: string): boolean {
  if (HIDDEN_EXACT.has(path)) return true
  if (PSEO.test(path)) return true
  return HIDDEN_PREFIXES.some((p) => path.startsWith(p))
}

function readTrail(): string[] {
  try {
    const raw = sessionStorage.getItem(KEY)
    const v = raw ? JSON.parse(raw) : []
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []
  } catch {
    return []
  }
}

function writeTrail(trail: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-MAX)))
  } catch {
    // Storage blocked (some private modes): the link just goes home.
  }
}

function cameFromThisSite(): boolean {
  try {
    return !!document.referrer && new URL(document.referrer).origin === window.location.origin
  } catch {
    return false
  }
}

// True only for the first page rendered after a full page load (not for
// later client-side navigations within the app), so the "did this visit come
// from another site?" check runs once per load.
let firstPageSeen = false
function isFirstPageOfLoad(): boolean {
  if (firstPageSeen) return false
  firstPageSeen = true
  return true
}

export default function PublicBackLink() {
  const pathname = usePathname() || "/"
  const router = useRouter()
  const [hasPrevious, setHasPrevious] = useState(false)

  // Record each page in this tab's trail. The first page of a visit that did
  // not come from this site resets the trail. Stepping back to the page just
  // before the current one is treated as going back (pop), anything else as
  // going forward (push).
  useEffect(() => {
    let trail = readTrail()
    if (isFirstPageOfLoad() && !cameFromThisSite()) trail = []
    if (trail[trail.length - 1] === pathname) {
      // Same page (a reload, or a re-render): nothing to record.
    } else if (trail.length >= 2 && trail[trail.length - 2] === pathname) {
      trail = trail.slice(0, -1)
    } else {
      trail = [...trail, pathname]
    }
    writeTrail(trail)
    setHasPrevious(trail.length >= 2)
  }, [pathname])

  if (hiddenOn(pathname)) return null

  const goBack = () => {
    if (hasPrevious) router.back()
    else router.push("/")
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:text-primary transition"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back
      </button>
    </div>
  )
}
