"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { hardSignOut } from "@/lib/signOut"
import DisplaySettingsMenu from "./DisplaySettingsMenu"

// Primary in-app destinations for a logged-in user.
const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/calendar", label: "Calendar" },
  { href: "/bills-debts", label: "Bills & Debts" },
  { href: "/goals", label: "Goals" },
  { href: "/insights", label: "Insights" },
  { href: "/ai-chat", label: "AI Chat" },
]

// Marketing tabs for logged-out visitors (Nov 30 2026). "How it works" is its
// own page (app/how-it-works), not a homepage anchor.
const PUBLIC_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/calculators", label: "Calculators" },
  { href: "/blog", label: "Financial Hub" },
]

export default function AppNav({ loggedIn }: { loggedIn: boolean }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // See lib/signOut.ts / app/auth/signout/route.ts (Aug 18 2026 fix) for why
  // this goes through a server-side route instead of calling
  // supabase.auth.signOut() + window.location.href directly here.
  const signOut = () => hardSignOut()

  const p = pathname || ""
  const isActive = (href: string) => p === href || p.startsWith(href + "/")

  // Logged-out visitors: the marketing top bar.
  //
  // Nov 30 2026 (Vince: "this can look better ... it should look professional
  // and organized"). The bar is a three-column grid set up in app/layout.tsx:
  // logo on the left, the five tabs centered, and on the right one settings
  // icon (theme/language/currency, which used to be three inline controls
  // crowding the tabs), "Log in" and the "Get started" button. Sized like
  // the SeatReaper bar (Vince, same day: "not so small"): 76px tall from sm
  // up, 15px semibold tabs, the md logo. Below lg
  // (1024px) the tabs move into a menu panel. Login stays visible and
  // unwrapped at every width (the Sep 12 2026 phone overflow fix).
  if (!loggedIn) {
    return (
      <>
        <nav className="hidden lg:flex items-center justify-self-center gap-1 xl:gap-2" aria-label="Main">
          {PUBLIC_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`rounded-lg px-3.5 py-2 text-[15px] font-semibold transition whitespace-nowrap ${
                isActive(l.href)
                  ? "text-primary bg-white/[0.07]"
                  : "text-secondary hover:text-primary hover:bg-white/[0.06]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="col-start-3 flex items-center justify-self-end gap-1 sm:gap-2">
          <DisplaySettingsMenu compact />
          <Link
            href="/login"
            className="whitespace-nowrap rounded-lg px-3 py-2 text-[15px] font-semibold text-primary transition hover:bg-white/[0.06]"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="hidden sm:inline-flex whitespace-nowrap rounded-xl bg-green-500 px-5 py-2.5 text-[15px] font-bold text-black shadow-[0_6px_20px_rgba(34,197,94,0.25)] transition hover:bg-green-600"
          >
            Get started
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden rounded-lg p-2 -mr-2 text-secondary transition hover:text-primary"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {open && (
          <div className="lg:hidden absolute left-0 right-0 top-full border-b border-default bg-surface shadow-lg">
            <div className="mx-auto flex max-w-7xl flex-col px-6 py-3">
              {PUBLIC_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`rounded-lg px-3 py-3 text-base font-medium transition ${
                    isActive(l.href) ? "text-primary bg-white/[0.07]" : "text-secondary hover:text-primary"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
              <Link
                href="/signup"
                onClick={() => setOpen(false)}
                className="mt-3 rounded-lg bg-green-500 px-4 py-3 text-center text-base font-semibold text-black transition hover:bg-green-600"
              >
                Get started free
              </Link>
            </div>
          </div>
        )}
      </>
    )
  }

  return (
    <>
      {/* Desktop nav */}
      <nav className="hidden md:flex gap-6 items-center">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`text-base font-semibold transition ${
              isActive(l.href) ? "text-green-400" : "text-secondary hover:text-primary"
            }`}
          >
            {l.label}
          </Link>
        ))}
        <Link
          href="/account"
          className={`text-base font-semibold transition ${
            isActive("/account") ? "text-green-400" : "text-secondary hover:text-primary"
          }`}
        >
          Account
        </Link>
        <button
          onClick={signOut}
          className="text-base font-semibold text-secondary hover:text-primary transition"
        >
          Sign out
        </button>
      </nav>

      {/* Mobile hamburger button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="md:hidden text-secondary p-2 -mr-2"
        aria-label="Menu"
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile dropdown panel (anchored under the sticky header) */}
      {open && (
        <div className="md:hidden absolute left-0 right-0 top-full bg-surface border-b border-default shadow-lg">
          <div className="flex flex-col px-6 py-2">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={`py-3 text-base font-medium border-b border-subtle/60 ${
                  isActive(l.href) ? "text-green-400" : "text-secondary"
                }`}
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className={`py-3 text-base font-medium border-b border-subtle/60 ${
                isActive("/account") ? "text-green-400" : "text-secondary"
              }`}
            >
              Account
            </Link>
            <button
              onClick={() => {
                setOpen(false)
                signOut()
              }}
              className="py-3 text-left text-base font-medium text-muted"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </>
  )
}
