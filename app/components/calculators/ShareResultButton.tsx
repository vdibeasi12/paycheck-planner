"use client"

// app/components/calculators/ShareResultButton.tsx
//
// Dec 2 2026. "Share my result" on the free calculators. Turns a result into
// a branded image (app/api/share-card) and hands it to the phone's share
// sheet, so it can go straight to Instagram, TikTok, Messages or X with a
// caption and a link back to the calculator. On a computer, where the share
// sheet usually cannot take an image, it downloads the image and copies the
// caption instead.
//
// The card content is built from the same lib/shareCards.ts functions the
// image route uses, so the caption and the picture always say the same thing.

import { useState } from "react"
import { Share2, Download, Check } from "lucide-react"
import { SHARE_LINK_SUFFIX, shareText, type ShareCardContent } from "@/lib/shareCards"

type Status = "idle" | "working" | "shared" | "downloaded" | "error"

export default function ShareResultButton({ card, query }: { card: ShareCardContent | null; query: string }) {
  const [status, setStatus] = useState<Status>("idle")

  if (!card) return null

  const link = `https://paycheckplanner.ai${card.path}${SHARE_LINK_SUFFIX}`
  const text = shareText(card)
  const imageUrl = `/api/share-card?${query}`
  const filename = `paycheck-planner-${card.kind}.png`

  async function onShare() {
    setStatus("working")
    try {
      const res = await fetch(imageUrl)
      if (!res.ok) throw new Error("image")
      const blob = await res.blob()
      const file = new File([blob], filename, { type: "image/png" })

      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
      if (nav.share && nav.canShare && nav.canShare({ files: [file] })) {
        try {
          await nav.share({ files: [file], text: `${text} ${link}` })
          setStatus("shared")
        } catch (e) {
          // The person closed the share sheet. Not an error worth showing.
          setStatus((e as Error)?.name === "AbortError" ? "idle" : "error")
        }
        return
      }

      // No file sharing here (most desktop browsers): download the image and
      // put the caption on the clipboard so it is one paste away.
      const objectUrl = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = objectUrl
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(objectUrl), 5000)
      try {
        await navigator.clipboard.writeText(`${text} ${link}`)
      } catch {
        /* clipboard blocked -- the download alone is still useful */
      }
      setStatus("downloaded")
    } catch {
      setStatus("error")
    }
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={onShare}
        disabled={status === "working"}
        className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60"
      >
        {status === "shared" || status === "downloaded" ? <Check size={16} /> : <Share2 size={16} />}
        {status === "working" ? "Making your image..." : "Share my result"}
      </button>
      <a
        href={imageUrl}
        download={filename}
        className="inline-flex items-center gap-1 text-xs text-gray-400 underline-offset-2 hover:text-gray-200 hover:underline"
      >
        <Download size={13} /> Save image
      </a>
      {status === "downloaded" && (
        <span className="text-xs text-gray-400">Image saved and caption copied -- paste it with your post.</span>
      )}
      {status === "error" && <span className="text-xs text-red-300">Couldn&apos;t make the image. Try Save image instead.</span>}
    </div>
  )
}
