import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { canUseAI } from "@/lib/permissions"
import { requestHasAiConsent, AI_CONSENT_REQUIRED_MESSAGE } from "@/lib/aiConsent"
import { checkAiRateLimit, AI_BRIEFLY_UNAVAILABLE_MESSAGE } from "@/lib/aiRateLimit"

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6"

// This route takes "debts" straight from the client body (not a DB read),
// so it's an unbounded-input vector like the chat routes -- cap the array
// size and each name's length before they go into the prompt.
const MAX_DEBTS = 100
const MAX_NAME_LENGTH = 200

export async function POST(req: Request) {
  try {
    // Nov 30 2026: nothing is sent to the AI provider unless the user has
    // said yes on the permission screen (Apple App Review 5.1.2(i)) -- see
    // lib/aiConsent.ts. Checked before the body is even read.
    if (!requestHasAiConsent(req)) {
      return NextResponse.json({ advice: AI_CONSENT_REQUIRED_MESSAGE }, { status: 403 })
    }
    const body = await req.json()
    const debts = Array.isArray(body?.debts) ? body.debts.slice(0, MAX_DEBTS) : []

    if (debts.length === 0) {
      return NextResponse.json({ advice: "Add debts to receive personalized AI insights." })
    }

    // Auth + plan gate (matches the dashboard: AI insight is Premium).
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ advice: "Log in to see AI insights." })
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("plan, is_admin")
      .eq("id", user.id)
      .maybeSingle()
    const effectivePlan = profile?.is_admin ? "connected" : (profile?.plan || "free")
    if (!canUseAI(effectivePlan)) {
      return NextResponse.json({
        advice: "Upgrade to Accelerate to unlock personalized AI insights on your debts.",
      })
    }

    // Per-user rate limit, DB-backed so it holds across serverless instances.
    // Protects the Anthropic budget from a single account hammering the route.
    // Fails closed: if the check cannot run, nothing is sent to the AI.
    const limit = await checkAiRateLimit(supabase, "ai")
    if (limit === "error") {
      return NextResponse.json({ advice: AI_BRIEFLY_UNAVAILABLE_MESSAGE }, { status: 503 })
    }
    if (limit === "limited") {
      return NextResponse.json({
        advice: "You have reached the AI insight limit for now. Please try again a bit later.",
      })
    }

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      console.error("ANTHROPIC_API_KEY is not set")
      return NextResponse.json({ advice: "AI insights aren't configured yet." })
    }

    // Compact the debts into a short, model-friendly summary.
    const lines = debts
      .map((d: any) => {
        const rawName = String(d.name ?? d.creditor ?? "Debt")
        const name = rawName.length > MAX_NAME_LENGTH ? rawName.slice(0, MAX_NAME_LENGTH) : rawName
        const bal = Number(d.balance ?? 0)
        const rate = Number(d.interest_rate ?? d.apr ?? 0)
        const min = Number(d.minimum_payment ?? d.min_payment ?? 0)
        return `- ${name}: balance $${bal}, APR ${rate}%, min payment $${min}`
      })
      .join("\n")

    const prompt = `Here are the user's debts:
${lines}

Give a short, specific insight (3-5 sentences, no preamble). Recommend snowball or avalanche based on these numbers, name which debt to target first and why, and give one concrete next step. Be encouraging and concrete. This is general educational information, not licensed financial advice.`

    const res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        system:
          "You are a concise personal-finance assistant inside the Paycheck Planner app. You give general educational guidance on debt payoff, not licensed financial advice.",
        messages: [{ role: "user", content: prompt }],
      }),
    })

    if (!res.ok) {
      const detail = await res.text()
      console.error("Anthropic API error (ai):", res.status, detail)
      return NextResponse.json({ advice: "Unable to generate advice right now." })
    }

    const data = await res.json()
    const text: string = Array.isArray(data?.content)
      ? data.content
          .filter((b: any) => b?.type === "text")
          .map((b: any) => b.text)
          .join("\n")
          .trim()
      : ""

    // aiGenerated marks a real insight, so the panel only offers "flag this
    // answer" on those.
    return NextResponse.json({ advice: text || "Unable to generate advice right now.", aiGenerated: text.length > 0 })
  } catch (err) {
    console.error("AI error:", err)
    return NextResponse.json({ advice: "Unable to generate advice right now." })
  }
}
