import { ImageResponse } from "next/og"
import { cardFromQuery, type ShareCardContent } from "@/lib/shareCards"

export const runtime = "edge"

// GET /api/share-card?kind=debt-payoff&b=5000&r=22&p=200&t=2026-12
//
// Dec 2 2026. The image behind the "Share my result" button on the free
// calculators. Portrait 1080x1350, the size Instagram, TikTok photo posts
// and X all show without cropping, and big enough to read on a phone.
//
// Public and unauthenticated on purpose -- the calculators are public. It is
// safe because it prints nothing it was handed: lib/shareCards.ts validates
// the raw numbers and recomputes the result with the calculator's own math
// (see the SECURITY / HONESTY RULE there). Anything invalid gets a generic
// branded card, never an error image someone might post.

const W = 1080
const H = 1350

async function logoDataUri(origin: string): Promise<string | null> {
  try {
    const res = await fetch(new URL("/logo-mark.png", origin))
    if (!res.ok) return null
    const bytes = new Uint8Array(await res.arrayBuffer())
    let bin = ""
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
    return `data:image/png;base64,${btoa(bin)}`
  } catch {
    return null
  }
}

function Brand({ logo }: { logo: string | null }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {logo ? <img src={logo} width={104} height={96} style={{ marginRight: 22 }} /> : null}
      <div style={{ display: "flex", fontSize: 50, fontWeight: 700 }}>
        <span style={{ color: "#ffffff" }}>Paycheck</span>
        <span style={{ color: "#34d399", marginLeft: 14 }}>Planner</span>
      </div>
    </div>
  )
}

function Card({ card, logo }: { card: ShareCardContent; logo: string | null }) {
  return (
    <div
      style={{
        width: W,
        height: H,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "90px 84px",
        backgroundColor: "#020617",
        backgroundImage: "radial-gradient(circle at 15% 10%, rgba(16,185,129,0.28), rgba(2,6,23,0) 55%)",
        fontFamily: "sans-serif",
        color: "#ffffff",
      }}
    >
      <Brand logo={logo} />

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: "#34d399", textTransform: "uppercase", letterSpacing: 4 }}>
          {card.eyebrow}
        </div>
        <div style={{ display: "flex", fontSize: 132, fontWeight: 700, lineHeight: 1.05, marginTop: 18 }}>{card.headline}</div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 56,
            padding: "40px 44px",
            borderRadius: 32,
            backgroundColor: "rgba(15,23,42,0.9)",
            border: "2px solid rgba(52,211,153,0.35)",
          }}
        >
          {card.lines.map((line, i) => (
            <div key={i} style={{ display: "flex", fontSize: 44, color: "#e2e8f0", marginTop: i === 0 ? 0 : 20 }}>
              {line}
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>{card.cta}</div>
        <div style={{ display: "flex", fontSize: 38, color: "#34d399", marginTop: 12 }}>{card.displayUrl}</div>
      </div>
    </div>
  )
}

function Generic({ logo }: { logo: string | null }) {
  return (
    <div
      style={{
        width: W,
        height: H,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#020617",
        fontFamily: "sans-serif",
        color: "#ffffff",
      }}
    >
      <Brand logo={logo} />
      <div style={{ display: "flex", fontSize: 44, color: "#94a3b8", marginTop: 40 }}>Free money calculators</div>
      <div style={{ display: "flex", fontSize: 40, color: "#34d399", marginTop: 16 }}>paycheckplanner.ai/calculators</div>
    </div>
  )
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const card = cardFromQuery(url.searchParams)
  const logo = await logoDataUri(url.origin)
  return new ImageResponse(card ? <Card card={card} logo={logo} /> : <Generic logo={logo} />, {
    width: W,
    height: H,
    headers: {
      // Same inputs always render the same image; let the CDN keep it.
      "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
    },
  })
}
