// lib/__tests__/aiRateLimit.test.ts
//
// Nov 30 2026. The AI rate limit must fail CLOSED: only an explicit "true"
// from the database lets a request reach the AI provider. Before this, an
// error from the check let every request through with no limit at all.
//
// Run with: npx tsx lib/__tests__/aiRateLimit.test.ts

import { checkAiRateLimit } from "../aiRateLimit"

let passed = 0
let failed = 0

function assertEq(actual: unknown, expected: unknown, label: string) {
  if (actual === expected) {
    passed++
  } else {
    failed++
    console.error(`FAIL: ${label} -- expected ${String(expected)}, got ${String(actual)}`)
  }
}

// A stand-in for the Supabase client: only rpc() is used.
function fakeClient(result: { data?: unknown; error?: unknown } | "throw") {
  const calls: Array<{ fn: string; args: unknown }> = []
  const client = {
    calls,
    rpc(fn: string, args: unknown) {
      calls.push({ fn, args })
      if (result === "throw") return Promise.reject(new Error("network down"))
      return Promise.resolve({ data: result.data ?? null, error: result.error ?? null })
    },
  }
  return client
}

async function main() {
  const quiet = console.error
  console.error = () => {}
  try {
    const ok = fakeClient({ data: true })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assertEq(await checkAiRateLimit(ok as any, "chat"), "ok", "true means under the limit")
    assertEq(ok.calls[0]?.fn, "check_and_increment_rate_limit", "calls the shared rate-limit function")
    assertEq((ok.calls[0]?.args as { p_bucket?: string })?.p_bucket, "chat", "passes the bucket through")

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assertEq(await checkAiRateLimit(fakeClient({ data: false }) as any, "ai"), "limited", "false means over the limit")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assertEq(await checkAiRateLimit(fakeClient({ data: null, error: { message: "boom" } }) as any, "ai"), "error", "an RPC error blocks (fails closed)")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assertEq(await checkAiRateLimit(fakeClient({ data: null }) as any, "ai"), "error", "a null answer blocks (fails closed)")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assertEq(await checkAiRateLimit(fakeClient({ data: "true" }) as any, "ai"), "error", "anything but boolean true blocks")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assertEq(await checkAiRateLimit(fakeClient("throw") as any, "ai"), "error", "a thrown error blocks (fails closed)")
  } finally {
    console.error = quiet
  }

  console.log(`aiRateLimit: ${passed} passed, ${failed} failed`)
  if (failed > 0) process.exit(1)
}

void main()
