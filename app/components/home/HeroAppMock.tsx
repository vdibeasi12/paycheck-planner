'use client'

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Receipt, TrendingDown, PiggyBank, Wallet, Bell, ChevronRight, Sparkles } from 'lucide-react'
import { formatUsd, type HomeSample } from '@/lib/homeSample'

// Nov 30 2026 (Vince: "can there be animation"). The window now plays a short
// intro the first time it appears: it rises in, the tiles fade up one after
// another, the dollar figures count up to the sample household's numbers,
// the trend line draws itself, the Money Score ring and the debt bar fill,
// and the two upcoming bills slide in. After that it floats gently and the
// notification dot pings. Everything is CSS plus one requestAnimationFrame
// counter, and all of it is switched off for visitors who ask their device
// for reduced motion: they see the finished numbers straight away.
//
// The counters start from the real value on the first render (so the server
// HTML and anyone without JavaScript see the right numbers) and only reset to
// zero in a layout effect. On a slow phone the page can become interactive
// after the window has already faded in with the real numbers showing; then
// the count-up is skipped rather than visibly snapping back to $0. It runs
// only while the window's rise-in is still in its first 300ms.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect
const COUNT_MS = 1400

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

// How far into its rise-in animation the window is, in ms (Infinity if that
// cannot be read, which means "too late to count up").
function riseElapsedMs(el: HTMLElement | null): number {
  try {
    const anim = el?.getAnimations?.().find((a) => (a as CSSAnimation).animationName === 'ppm-rise')
    const time = anim?.currentTime
    return typeof time === 'number' ? time : Infinity
  } catch {
    return Infinity
  }
}

// 0 -> 1 over COUNT_MS after `delayMs`, eased out. Stays at 1 (the real
// numbers) when motion is reduced or the window is already on screen.
function useIntroProgress(delayMs: number, windowRef: RefObject<HTMLDivElement | null>): number {
  const [t, setT] = useState(1)
  useIsoLayoutEffect(() => {
    if (prefersReducedMotion()) return
    if (riseElapsedMs(windowRef.current) > 300) return
    setT(0)
    let raf = 0
    let start = 0
    const timer = window.setTimeout(() => {
      const step = (now: number) => {
        if (!start) start = now
        const x = Math.min(1, (now - start) / COUNT_MS)
        setT(1 - Math.pow(1 - x, 3))
        if (x < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [delayMs, windowRef])
  return t
}

// Class names are prefixed (ppm-) so they cannot collide with anything else
// on the page. Delays are set per element with the --d custom property.
const INTRO_CSS = `
@keyframes ppm-rise { from { opacity: 0; transform: translateY(24px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes ppm-up { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes ppm-slide { from { opacity: 0; transform: translateX(-14px); } to { opacity: 1; transform: none; } }
@keyframes ppm-draw { from { stroke-dashoffset: 220; } to { stroke-dashoffset: 0; } }
@keyframes ppm-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ppm-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes ppm-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes ppm-ping { 0% { transform: scale(1); opacity: 0.7; } 80%, 100% { transform: scale(2.6); opacity: 0; } }
@keyframes ppm-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0); } 50% { box-shadow: 0 0 24px 0 rgba(34,197,94,0.22); } }
.ppm-float { animation: ppm-float 7s ease-in-out 2.4s infinite; }
.ppm-rise { animation: ppm-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
.ppm-up { animation: ppm-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) both; }
.ppm-slide { animation: ppm-slide 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) both; }
.ppm-draw { stroke-dasharray: 220; animation: ppm-draw 1.6s ease-out 0.3s both; }
.ppm-fill { animation: ppm-fade 1.2s ease-out 0.6s both; }
.ppm-grow { transform-origin: left center; animation: ppm-grow 1.4s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) both; }
.ppm-ping { animation: ppm-ping 2.2s cubic-bezier(0, 0, 0.2, 1) 2s infinite; }
.ppm-glow { animation: ppm-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0s) both, ppm-glow 3.5s ease-in-out 2.6s infinite; }
@media (prefers-reduced-motion: reduce) {
  .ppm-float, .ppm-rise, .ppm-up, .ppm-slide, .ppm-draw, .ppm-fill, .ppm-grow, .ppm-ping, .ppm-glow { animation: none !important; }
  .ppm-ping { display: none; }
}
`

const delay = (s: number) => ({ ['--d' as string]: `${s}s` }) as React.CSSProperties

// A quiet 8-point cash-flow trend line behind the paycheck figure -- purely
// visual (no new copy), added Aug 23 2026 so the window reads as a real
// product screen with real underlying data rather than a static marketing
// card. Illustrative, matching the sample data used throughout the mock.
const SPARK_POINTS = '0,34 20,30 40,32 60,22 80,25 100,14 120,18 140,4'

/**
 * The hero's right-hand visual. This is deliberately built as a small,
 * self-contained "app window" -- header/tab chrome, a 2x2 stat grid, a
 * score + debt-progress row, and an upcoming-obligations list -- rather
 * than a single stat card. The goal (Aug 2026 composition rebuild) is that
 * this reads as a real product screen a visitor could actually be looking
 * at, not a marketing card that happens to contain numbers.
 *
 * Nov 30 2026: every figure and date now comes from lib/homeSample.ts (one
 * sample household for the whole homepage). The upcoming bills used to be
 * frozen at "Aug 29" / "Sep 2" beside a live December paycheck date, and the
 * debt tile said "$6,120 left" while the payoff section said $18,400. The
 * "Available" tile is now named what the app calls it: Safe to Spend.
 */
export default function HeroAppMock({ sample }: { sample: HomeSample }) {
  // One shared progress for the headline and the tiles, a slightly later one
  // for the score and debt row, so the numbers land in reading order.
  const windowRef = useRef<HTMLDivElement>(null)
  const t = useIntroProgress(250, windowRef)
  const t2 = useIntroProgress(650, windowRef)
  const n = (v: number, p: number) => formatUsd(Math.round(v * p))
  return (
    <div className="relative w-full">
      <style dangerouslySetInnerHTML={{ __html: INTRO_CSS }} />
      {/* Depth layers behind the window so it feels lifted off the page,
          not just another bordered box sitting flush with everything else. */}
      <div className="absolute -inset-5 md:-inset-8 rounded-[40px] bg-gradient-to-br from-green-500/15 via-transparent to-blue-500/15 blur-3xl" aria-hidden="true" />
      <div className="absolute -right-4 -bottom-4 w-full h-full rounded-[28px] border border-white/5 bg-white/[0.02]" aria-hidden="true" />

      <div className="ppm-float relative">
      <div ref={windowRef} className="ppm-rise relative bg-[#0b1220] border border-white/10 rounded-[28px] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.55)]">
        {/* App chrome */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            </span>
            <span className="text-xs font-bold text-gray-300 ml-1.5">Paycheck Planner</span>
          </div>
          <span className="relative w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
            <Bell size={13} className="text-gray-400" />
            <span className="ppm-ping absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-400" aria-hidden="true" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-400 ring-2 ring-[#0b1220]" />
          </span>
        </div>

        {/* Compact tab row -- context, not full navigation */}
        <div className="flex items-center gap-1 px-4 sm:px-6 pt-3.5">
          {['Overview', 'Bills', 'Debt', 'Goals'].map((tab, i) => (
            <span
              key={tab}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                i === 0 ? 'bg-white/10 text-white' : 'text-gray-500'
              }`}
            >
              {tab}
            </span>
          ))}
        </div>

        <div className="px-5 sm:px-7 pt-5 pb-6">
          {/* Next paycheck -- the single dominant figure. Number leads,
              label trails underneath it (not the other way around) so the
              money is what the eye hits first. */}
          <div className="relative flex items-start justify-between gap-4 mb-7">
            {/* Faint trend line behind the figure -- depth, not decoration
                for its own sake: it's the kind of chart a real cash-flow
                screen would actually show. */}
            <svg
              className="pointer-events-none absolute -left-1 top-1 w-[150px] h-[42px] opacity-[0.35]"
              viewBox="0 0 140 38"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polyline className="ppm-fill" points={`${SPARK_POINTS} 140,38 0,38`} fill="url(#sparkFill)" stroke="none" />
              <polyline className="ppm-draw" points={SPARK_POINTS} fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="relative">
              <div className="text-[52px] sm:text-[60px] leading-none font-extrabold tabular-nums">{n(sample.paycheck, t)}</div>
              <div className="text-[13px] font-bold uppercase tracking-wider text-gray-500 mt-2.5">Next Paycheck</div>
              <div className="text-xs text-gray-500 mt-1">{sample.nextPaydayLabel}</div>
            </div>
            <div className="ppm-up relative inline-flex items-center gap-1.5 rounded-full bg-green-500/10 border border-green-500/30 px-3 py-1.5 text-xs font-semibold text-green-400 shrink-0 mt-2" style={delay(1.5)}>
              <span className="relative flex w-1.5 h-1.5">
                <span className="ppm-ping absolute inset-0 rounded-full bg-green-400" aria-hidden="true" />
                <span className="relative w-1.5 h-1.5 rounded-full bg-green-400" />
              </span>
              On track
            </div>
          </div>

          {/* 2x2 allocation grid -- each figure is its own tile, not a row.
              Value leads (big), label trails (small) in every tile. */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            {[
              { label: 'Bills', value: n(sample.bills, t), icon: Receipt, color: 'text-blue-400' },
              { label: 'Debt Payment', value: n(sample.debtPayment, t), icon: TrendingDown, color: 'text-green-400' },
              { label: 'Savings', value: n(sample.savings, t), icon: PiggyBank, color: 'text-emerald-400' },
              { label: 'Safe to Spend', value: n(sample.safeToSpend, t), icon: Wallet, color: 'text-green-400', highlight: true },
            ].map((s, i) => (
              <div
                key={s.label}
                className={`${s.highlight ? 'ppm-glow' : 'ppm-up'} rounded-xl px-4 py-3.5 border ${
                  s.highlight ? 'bg-green-500/10 border-green-500/30' : 'bg-white/[0.03] border-white/10'
                }`}
                style={delay(0.3 + i * 0.1)}
              >
                <div className={`text-2xl sm:text-[28px] font-extrabold tabular-nums leading-none ${s.highlight ? 'text-green-400' : 'text-white'}`}>{s.value}</div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-500 mt-2">
                  <s.icon size={12} className={s.color} />
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* Money score + debt progress side by side -- both lead with
              their number, not their label. */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="ppm-up rounded-xl px-4 py-3.5 border border-white/10 bg-white/[0.03] flex items-center gap-3.5" style={delay(0.7)}>
              <div
                className="relative w-14 h-14 rounded-full flex items-center justify-center shrink-0"
                style={{ background: `conic-gradient(#22c55e 0% ${78 * t2}%, rgba(255,255,255,0.1) ${78 * t2}% 100%)` }}
              >
                <div className="w-10 h-10 rounded-full bg-[#0b1220] flex items-center justify-center text-lg font-extrabold tabular-nums">{Math.round(78 * t2)}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Money Score</div>
                <div className="text-sm font-semibold text-green-400">Good &uarr;</div>
              </div>
            </div>
            <div className="ppm-up rounded-xl px-4 py-3.5 border border-white/10 bg-white/[0.03]" style={delay(0.8)}>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-2xl font-extrabold tabular-nums text-white">{Math.round(sample.debtPaidPct * t2)}%</span>
                <span className="text-[10px] text-gray-500">{formatUsd(sample.debtLeft)} left</span>
              </div>
              <div className="bg-white/10 rounded-full h-1.5 overflow-hidden mb-1.5">
                <div className="h-full" style={{ width: `${sample.debtPaidPct}%` }}>
                  <div className="ppm-grow bg-gradient-to-r from-green-500 to-green-400 h-full rounded-full" style={delay(0.9)} />
                </div>
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Debt Progress</div>
            </div>
          </div>

          {/* Upcoming obligations */}
          <div className="ppm-up rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3" style={delay(1.0)}>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Upcoming</span>
              <ChevronRight size={12} className="text-gray-600" />
            </div>
            <div className="flex flex-col gap-2">
              {sample.upcoming.slice(0, 2).map((o, i) => (
                <div key={o.name} className="ppm-slide flex items-center justify-between gap-3 text-sm" style={delay(1.15 + i * 0.12)}>
                  <span className="text-gray-300">{o.name}</span>
                  <span className="flex items-center gap-3 tabular-nums">
                    <span className="text-gray-300">{formatUsd(o.amount)}</span>
                    <span className="w-14 text-right text-gray-500">{o.dateLabel}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Floating callout -- small, secondary, reinforces "planned" without
          competing with the main window for attention. Nov 30 2026: moved
          from bottom-10 (where it sat on top of the Upcoming list and hid
          the bill names) to straddle the window's bottom edge, clear of it. */}
      <div className="ppm-up hidden lg:flex absolute -left-8 -bottom-6 items-center gap-2 bg-[#0b1220] border border-white/10 rounded-2xl px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.4)]" style={delay(1.6)}>
        <Sparkles size={14} className="text-green-400" />
        <span className="text-xs font-semibold text-gray-200">Every dollar has a job</span>
      </div>
    </div>
  )
}