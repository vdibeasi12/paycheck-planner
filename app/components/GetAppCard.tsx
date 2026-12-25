"use client"

// app/components/GetAppCard.tsx
//
// "Get the app" card for content pages (first used by the iPhone launch post
// on the blog, Dec 24 2026). Same rules as the homepage section:
//
//   - md and up: the QR code is the call to action. It points at /app, which
//     sends an iPhone to the App Store and an Android phone to Google Play,
//     so one code serves both.
//   - below md: you cannot scan the screen you are holding, so the phone gets
//     the two store buttons instead. Each passes ?store= so it opens the
//     store it names.
//   - inside the native apps: nothing. Pitching the app inside the app is
//     pointless, and App Store Guideline 2.3.10 forbids showing the other
//     platform's store inside the iOS app.
import AppQrCode from "./AppQrCode"
import { useIsNativeApp } from "@/lib/platform"

export default function GetAppCard({ source = "blog" }: { source?: string }) {
  const native = useIsNativeApp()
  if (native === true) return null

  const s = encodeURIComponent(source)
  const button =
    "inline-flex items-center gap-2 rounded-lg border border-gray-700 bg-black px-4 py-2 text-sm text-gray-200 transition hover:border-gray-500"

  return (
    <div className="mt-10 rounded-2xl border border-gray-800 bg-[#0f172a] p-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-lg font-bold text-white">Get the Paycheck Planner app</p>
          <p className="mt-1 text-sm text-gray-400">
            Free on the App Store and Google Play. Listed as &quot;Paycheck Planner: Debt &amp; Bills.&quot;
          </p>
          <p className="mt-3 hidden text-sm text-gray-400 md:block">
            Point your phone&apos;s camera at the code. It opens the right store for your phone,
            iPhone or Android.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href={`/app?s=${s}&store=ios`} className={button}>
              <span className="text-xs text-gray-400">Download on the</span>
              <span className="font-semibold">App Store</span>
            </a>
            <a href={`/app?s=${s}&store=play`} className={button}>
              <span className="text-xs text-gray-400">Get it on</span>
              <span className="font-semibold">Google Play</span>
            </a>
          </div>
        </div>

        <div className="hidden shrink-0 flex-col items-center md:flex">
          <div
            className="rounded-xl border border-gray-700 bg-white p-3"
            title="Scan to get the Paycheck Planner app"
          >
            <AppQrCode className="h-44 w-44" />
          </div>
          <p className="mt-2 text-xs text-gray-500">Scan with iPhone or Android</p>
        </div>
      </div>
    </div>
  )
}
