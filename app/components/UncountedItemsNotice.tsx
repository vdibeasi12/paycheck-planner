"use client"

// app/components/UncountedItemsNotice.tsx
//
// Jan 2 2027 (Phase 1 of the product audit). Sits next to every Safe to
// Spend figure and names anything the number left out because it has no
// due day -- see lib/uncountedItems.ts for why and for the exact rule.
// Renders nothing when every bill and debt payment is counted, which is
// the normal case.

import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import { useFormatCurrency } from "@/lib/i18n/formatCurrency"
import { frequencyWord, type UncountedItem } from "@/lib/uncountedItems"

export default function UncountedItemsNotice({
  items,
  className = "",
}: {
  items: UncountedItem[]
  className?: string
}) {
  const formatMoney = useFormatCurrency()
  if (items.length === 0) return null

  const shown = items.slice(0, 3)
  const more = items.length - shown.length
  const noun = items.length === 1 ? (items[0].kind === "debt" ? "debt payment" : "bill") : "payments"

  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm ${className}`}
    >
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-500" aria-hidden="true" />
      <div className="min-w-0 text-primary">
        <p className="font-semibold">
          {items.length === 1 ? "1 " : `${items.length} `}
          {noun} {items.length === 1 ? "isn't" : "aren't"} counted in Safe to Spend yet
        </p>
        <p className="mt-0.5 text-secondary">
          {shown.map((it, i) => (
            <span key={`${it.kind}-${it.name}-${i}`}>
              {i > 0 ? ", " : ""}
              {it.name} ({formatMoney(it.amount)}/{frequencyWord(it.frequency)})
            </span>
          ))}
          {more > 0 ? ` and ${more} more` : ""}
          {items.length === 1 ? " has" : " have"} no due day, so the number above doesn&apos;t set that money aside.{" "}
          <Link href="/bills-debts" className="font-semibold text-emerald-500 underline-offset-2 hover:underline">
            Add a due day
          </Link>
        </p>
      </div>
    </div>
  )
}
