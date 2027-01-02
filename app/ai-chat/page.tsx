"use client"

// app/ai-chat/page.tsx
//
// Nov 30 2026 rebuild (Vince: "like having an accountant and CFO in your
// pocket"). The assistant now answers from the user's own numbers -- see
// app/api/chat/route.ts and lib/financialContext.ts -- so this screen:
//  - asks permission first, in plain words, before anything is sent to the
//    AI provider (Apple App Review 5.1.2(i); lib/aiConsent.ts), with a
//    "Stop sharing" link to take it back;
//  - offers starter questions a CFO would get asked ("can I afford...",
//    "what's due before payday");
//  - renders the assistant's short bullet lists and bold key number instead
//    of one run-on paragraph;
//  - fixes the old quick-action buttons, which set the input and submitted
//    in the same tick, so the submit handler still saw the empty input and
//    nothing was ever sent;
//  - uses the theme tokens, so it reads correctly in light and dark mode;
//  - lets the user flag an answer that looks wrong (AiAnswerFlag), which
//    records the question and answer for review.

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Send, Sparkles } from "lucide-react"
import { AiConsentCard } from "@/app/components/AiConsentPrompt"
import AiAnswerFlag from "@/app/components/AiAnswerFlag"
import { aiJsonHeaders, hasAiConsent, setAiConsent } from "@/lib/aiConsent"

// question: set on real answers from the assistant (not the greeting or a
// connection error), so those answers can be flagged with what was asked.
type Message = { id: string; role: "user" | "assistant"; content: string; question?: string }

const GREETING: Message = {
  id: "greeting",
  role: "assistant",
  content:
    "Hi! I can see the balances, paychecks, bills, debts and goals you've entered, so ask me about your money the way you'd ask your own CFO. For example: can I afford something, what's due before payday, or how to get out of debt faster.",
}

// Jan 2 2027 (audit Phase 3, R6): the seven questions from the product
// brief, each one answerable from the client file (lib/financialContext.ts).
const STARTERS = [
  "Can I afford a $150 purchase?",
  "What bills are due before my next paycheck?",
  "Can I pay an extra $100 toward my credit card?",
  "What happens if my paycheck is delayed?",
  "How much interest could I save by paying more?",
  "How can I raise my Safe to Spend?",
  "Am I on track with my goals?",
]

const WHAT_IS_SENT =
  "your questions, plus a summary of the balances, income, bills, debts and goals you've entered in Paycheck Planner"

// **bold** inside one line of text.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className="font-semibold text-primary">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

// Paragraphs and "- " bullet lists. Built as React elements, never as HTML,
// so nothing the model writes can inject markup.
function Formatted({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let bullets: string[] = []
  const flush = () => {
    if (bullets.length) {
      blocks.push(
        <ul key={`ul${blocks.length}`} className="ml-4 list-disc space-y-1">
          {bullets.map((b, i) => (
            <li key={i}>{inline(b)}</li>
          ))}
        </ul>
      )
      bullets = []
    }
  }
  for (const raw of text.split("\n")) {
    const line = raw.trim()
    const bullet = line.match(/^(?:[-*]|\d+\.)\s+(.*)$/)
    if (bullet) {
      bullets.push(bullet[1])
      continue
    }
    flush()
    if (line) blocks.push(<p key={`p${blocks.length}`}>{inline(line.replace(/^#+\s*/, ""))}</p>)
  }
  flush()
  return <div className="space-y-2">{blocks}</div>
}

export default function AIChatPage() {
  // null until read from storage after mount (avoids a server/client mismatch).
  const [consent, setConsent] = useState<boolean | null>(null)
  const [messages, setMessages] = useState<Message[]>([GREETING])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setConsent(hasAiConsent())
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, loading])

  async function send(text: string, fromStarter = false) {
    const question = text.trim()
    if (!question || loading) return
    const userMessage: Message = { id: `u${Date.now()}`, role: "user", content: question }
    const history = messages
      .filter((m) => m.id !== "greeting")
      .map((m) => ({ role: m.role, content: m.content }))
    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setLoading(true)
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: aiJsonHeaders(),
        body: JSON.stringify({ message: question, history, fromStarter }),
      })
      const data = await res.json().catch(() => ({}))
      if (data?.consentRequired) {
        setAiConsent(false)
        setConsent(false)
      }
      const answered = res.ok && data?.aiGenerated === true && typeof data?.response === "string"
      setMessages((prev) => [
        ...prev,
        {
          id: `a${Date.now()}`,
          role: "assistant",
          content: typeof data?.response === "string" && data.response ? data.response : "Sorry, please try that again.",
          question: answered ? question : undefined,
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e${Date.now()}`, role: "assistant", content: "Sorry, I couldn't reach the assistant. Please check your connection and try again." },
      ])
    } finally {
      setLoading(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void send(input)
  }

  function stopSharing() {
    setAiConsent(false, true)
    setConsent(false)
    setMessages([GREETING])
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-400">
          <Sparkles size={20} />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-primary">AI Money Assistant</h1>
          <p className="text-sm text-secondary">Answers from your own Paycheck Planner numbers.</p>
        </div>
      </div>

      {consent === null ? (
        <div className="h-40 animate-pulse rounded-2xl border border-slate-500/30 bg-slate-500/20" />
      ) : consent === false ? (
        <div className="space-y-4">
          <AiConsentCard
            whatIsSent={WHAT_IS_SENT}
            onAllow={() => {
              setAiConsent(true, true)
              setConsent(true)
            }}
          />
          <p className="text-sm text-muted">
            The assistant needs this permission to work. Everything else in Paycheck Planner works without it.
          </p>
        </div>
      ) : (
        <>
          <div
            ref={scrollRef}
            className="h-[55vh] min-h-[320px] space-y-4 overflow-y-auto rounded-2xl border border-default bg-surface p-4 sm:p-5"
            aria-live="polite"
          >
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-emerald-500 text-black"
                      : "border border-default bg-surface-alt text-secondary"
                  }`}
                >
                  {m.role === "user" ? <p className="whitespace-pre-wrap">{m.content}</p> : <Formatted text={m.content} />}
                  {m.role === "assistant" && m.question && (
                    <AiAnswerFlag feature="AI Money Assistant" question={m.question} answer={m.content} />
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex gap-1.5 rounded-2xl border border-default bg-surface-alt px-4 py-3" aria-label="Thinking">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500 [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500 [animation-delay:300ms]" />
                </div>
              </div>
            )}
          </div>

          {messages.length === 1 && (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {STARTERS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void send(q, true)}
                  disabled={loading}
                  className="rounded-xl border border-default bg-surface px-3 py-2.5 text-left text-sm font-medium text-secondary transition hover:border-emerald-500/50 hover:text-primary disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-4 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your money..."
              maxLength={4000}
              disabled={loading}
              aria-label="Your question"
              className="min-w-0 flex-1 rounded-xl border border-default bg-surface px-4 py-3 text-primary placeholder:text-muted focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send"
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </form>

          <p className="mt-3 text-xs text-muted">
            General information from your own entries, not licensed financial, tax or legal advice. Your questions and a
            summary of your numbers are sent to our AI provider, Anthropic.{" "}
            <button type="button" onClick={stopSharing} className="underline hover:text-primary">
              Stop sharing
            </button>
          </p>
        </>
      )}
    </div>
  )
}
