import Link from "next/link"
import { Calculator, CalendarDays, MessageSquare, Plus } from "lucide-react"

// app/components/HomeQuickActions.tsx
//
// Jan 2 2027 (product audit, Phase 1). The three or four things people do
// from Home, one tap each, right under the Safe to Spend card -- instead of
// hunting for them in the sidebar. "Can I afford it?" jumps to the
// shopping-cart check further down the same page (WhatIfSpend, #afford).

const ACTIONS = [
  { href: "#afford", label: "Can I afford it?", Icon: Calculator },
  { href: "/bills-debts", label: "Add a bill", Icon: Plus },
  { href: "/calendar", label: "Upcoming", Icon: CalendarDays },
  { href: "/ai-chat", label: "Ask AI", Icon: MessageSquare },
]

export default function HomeQuickActions({ showAfford = true }: { showAfford?: boolean }) {
  // The afford check is hidden for split-account households (it reasons
  // against one pooled number), so its shortcut is too.
  const actions = showAfford ? ACTIONS : ACTIONS.filter((a) => a.href !== "#afford")
  return (
    <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {actions.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          className="flex items-center justify-center gap-2 rounded-xl border border-default bg-surface px-3 py-3 text-sm font-semibold text-primary transition hover:border-emerald-500/60"
        >
          <Icon size={16} className="text-emerald-400" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  )
}
