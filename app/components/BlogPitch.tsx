"use client"

import Link from "next/link"
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react"
import { trackCta } from "@/lib/trackClient"
import type { Pitch } from "@/lib/blogPitches"

// Jan 2 2027: the two call-outs on every blog post (see lib/blogPitches.ts).
// Labeled as Paycheck Planner's own product so it never reads as neutral
// advice. Clicks count toward the admin "Start Free clicked" step
// (cta names starting with get_started).

export function BlogPitchInline({ pitch, href }: { pitch: Pitch; href: string }) {
  return (
    <aside className="not-prose my-8 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm">
      <p className="text-gray-200">
        <Sparkles size={14} className="mr-1.5 inline -mt-0.5 text-emerald-400" />
        {pitch.inline}{" "}
        <Link
          href={href}
          onClick={() => trackCta("get_started_blog_inline")}
          className="font-semibold text-emerald-400 hover:underline"
        >
          Try it free
        </Link>
      </p>
    </aside>
  )
}

export function BlogPitchCard({ pitch, href }: { pitch: Pitch; href: string }) {
  return (
    <section className="mt-10 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 to-[#0f172a] p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">From Paycheck Planner</p>
      <h2 className="mt-1 text-2xl font-bold text-white">{pitch.headline}</h2>
      <p className="mt-2 text-gray-300">{pitch.body}</p>
      <ul className="mt-4 space-y-2">
        {pitch.bullets.map((b) => (
          <li key={b} className="flex items-start gap-2 text-sm text-gray-200">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" />
            {b}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link
          href={href}
          onClick={() => trackCta("get_started_blog_end")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-black hover:bg-emerald-400"
        >
          Start free <ArrowRight size={15} />
        </Link>
        <Link href="/how-it-works" className="text-sm font-semibold text-gray-300 hover:text-white">
          See how it works
        </Link>
      </div>
    </section>
  )
}
