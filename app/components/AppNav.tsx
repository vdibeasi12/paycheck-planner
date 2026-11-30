"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { hardSignOut } from "@/lib/signOut"

// Primary in-app destinations for a logged-in user.
const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/calendar", label: "Calendar" },
  { href: "/bills-debts", label: "Bills & Debts" },
  { href: "/goals", label: "Goals" },
  { href: "/insights", label: "Insights" },
  { href: "/ai-chat", label: "AI Chat" },
]

// Marketing tabs for logged-out visitors (Nov 30 2026). "How it works" is the
// homepage section with id="how-it-works" (app/page.tsx).
const PUBLIC_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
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

  // Logged-out visitors see the marketing tabs.
  //
  // Nov 30 2026 (Vince): the logged-out bar used to be just Pricing + Login,
  // so Features, Calculators and the Financial Hub were only reachable from
  // the footer. Five tabs now, inline from xl (1280px) up -- at 1024px the
  // theme/language/currency controls leave no room and the logo wrapped onto
  // its own line -- and below that they fold into a menu button so the row
  // never runs off a phone. Login stays visible and unwrapped at every width
  // (the Sep 12 2026 overflow fix: whitespace-nowrap, tight padding).
  if (!loggedIn) {
    return (
      <>
        <nav className="hidden xl:flex items-center gap-6" aria-label="Main">
          {PUBLIC_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm font-medium transition whitespace-nowrap ${
                isActive(l.href) ? "text-green-400" : "text-secondary hover:text-primary"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/login"
          className="bg-green-500 hover:bg-green-600 text-black font-semibold px-4 sm:px-6 py-2 rounded text-sm transition whitespace-nowrap"
        >
          Login
        </Link>
        <button
          onClick={() => setOpen((v) => !v)}
          className="xl:hidden text-secondary p-2 -mr-2"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        {open && (
          <div className="xl:hidden absolute left-0 right-0 top-full bg-surface border-b border-default shadow-lg">
            <div className="flex flex-col px-6 py-2">
              {PUBLIC_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`py-3 text-base font-medium border-b border-subtle/60 last:border-b-0 ${
                    isActive(l.href) ? "text-green-400" : "text-secondary"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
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
