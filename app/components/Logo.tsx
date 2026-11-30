// app/components/Logo.tsx
//
// Nov 30 2026 (Vince: "this logo should be on the hero page in a professional
// look"). The logo used to be the whole PNG -- wallet mark plus the
// "Paycheck Planner" wordmark -- sitting on a white rounded chip, because its
// navy "Paycheck" disappears on the dark theme. The chip read as a sticker
// stuck on the header.
//
// Now: the wallet mark alone (public/logo-mark.png, cut from Vince's master
// logo with a transparent background) next to the wordmark set as real
// text, stacked the same way the master logo is. "Paycheck" is white on the
// dark theme and the logo's own navy on the light one, and "Planner" the
// logo's own green, a touch brighter on dark so it keeps its contrast. Text
// instead of an image means it is sharp at every size and screen, and works
// in both themes with no chip.
//
// Used by the logged-out top bar (app/layout.tsx) and the logged-in sidebar
// and mobile header (Sidebar.tsx). The full logo PNG (public/logo.png) is
// still what social cards and structured data point at.

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl" | "2xl"
  className?: string
}

// Mark height and wordmark size per size step. The wordmark's two lines
// together are about the mark's height, as in the master logo.
const SIZES: Record<NonNullable<LogoProps["size"]>, { mark: string; text: string; gap: string }> = {
  sm: { mark: "h-9", text: "text-[16px]", gap: "gap-2" },
  md: { mark: "h-11", text: "text-[19px]", gap: "gap-2.5" },
  lg: { mark: "h-14", text: "text-[24px]", gap: "gap-3" },
  xl: { mark: "h-20", text: "text-[34px]", gap: "gap-4" },
  "2xl": { mark: "h-28", text: "text-[46px]", gap: "gap-5" },
}

export default function Logo({ size = "md", className = "" }: LogoProps) {
  const s = SIZES[size]
  return (
    <span className={`inline-flex items-center ${s.gap} ${className}`}>
      <img src="/logo-mark.png" alt="" aria-hidden="true" width={173} height={160} className={`${s.mark} w-auto shrink-0`} />
      <span className={`flex flex-col font-extrabold leading-[0.95] tracking-[-0.01em] ${s.text}`}>
        <span className="text-primary [html[data-theme=light]_&]:text-[#19325c]">Paycheck</span>
        <span className="text-[#5cb83a] [html[data-theme=light]_&]:text-[#3d8f22]">Planner</span>
      </span>
    </span>
  )
}
