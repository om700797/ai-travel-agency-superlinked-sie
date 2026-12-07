#!/usr/bin/env node
// Golden-set runner for the Mercury travel chat route.
// Usage: node scripts/run-eval.mjs [baseUrl]
// Needs a running server and MERCURY_API_KEY set for that server.

import { readFile } from "node:fs/promises";

const baseUrl = process.argv[2] ?? process.env.EVAL_BASE_URL ?? "http://127.0.0.1:3000";
const file = new URL("../evals/mercury.travel.eval.json", import.meta.url);
const cases = JSON.parse(await readFile(file, "utf8"));

// The chat route limits one visitor to CHAT_LIMITS.rateLimit (8 per 60s). The
// runner is one visitor, so it spaces its calls to stay inside that budget:
// without this, cases 9+ come back 429 in ~20ms and look like prompt failures.
const WINDOW_MS = Number(process.env.EVAL_WINDOW_MS ?? 60_000);
const MAX_PER_WINDOW = Number(process.env.EVAL_MAX_PER_WINDOW ?? 8);
const sent = [];

async function pace() {
  for (;;) {
    const now = Date.now();
    while (sent.length && sent[0] <= now - WINDOW_MS) sent.shift();
    if (sent.length < MAX_PER_WINDOW) {
      sent.push(now);
      return;
    }
    const waitMs = sent[0] + WINDOW_MS - now + 50;
    console.log(`  … pacing: waiting ${Math.ceil(waitMs / 1000)}s for the visitor rate-limit window`);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
}

async function ask(prompt) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await pace();
    const started = Date.now();
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: prompt }] }),
    });
    const latencyMs = Date.now() - started;
    if (!response.ok || !response.body) {
      let code = String(response.status);
      try {
        code = (await response.json()).error?.code ?? code;
      } catch {
        /* non-JSON body */
      }
      // A 429 is the app's own guardrail, not an answer to the prompt: wait out
      // Retry-After and try the same case again instead of scoring it as a miss.
      if (response.status === 429 && attempt < 3) {
        const retryAfter = Number(response.headers.get("retry-after") ?? 60) || 60;
        console.log(`  … rate limited, retrying in ${retryAfter}s`);
        sent.length = 0;
        await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000 + 500));
        continue;
      }
      return { text: "", latencyMs, status: response.status, code };
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const frame = buffer.slice(0, boundary).trim();
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf("\n\n");
        if (!frame.startsWith("data:")) continue;
        const payload = JSON.parse(frame.slice(5).trim());
        if (payload.delta) text += payload.delta;
      }
    }
    return { text, latencyMs, status: response.status, code: "ok" };
  }
  return { text: "", latencyMs: 0, status: 429, code: "rate_limited" };
}

const results = [];
for (const testCase of cases) {
  const result = await ask(testCase.prompt);
  const mustMatch = (testCase.mustMatch ?? []).map((pattern) => ({
    pattern,
    ok: new RegExp(pattern, "i").test(result.text),
  }));
  const mustNotMatch = (testCase.mustNotMatch ?? []).map((pattern) => ({
    pattern,
    ok: !new RegExp(pattern, "i").test(result.text),
  }));
  const passed = result.code === "ok" && [...mustMatch, ...mustNotMatch].every((check) => check.ok);
  results.push({ id: testCase.id, tags: testCase.tags ?? [], passed, latencyMs: result.latencyMs, code: result.code, mustMatch, mustNotMatch, text: result.text });
  const failed = [...mustMatch, ...mustNotMatch].filter((check) => !check.ok).map((check) => check.pattern);
  const reason = failed.length
    ? `failed: ${failed.join(", ")}`
    : result.code === "ok"
      ? ""
      : `route error: ${result.code}`;
  console.log(`${passed ? "PASS" : "FAIL"}  ${testCase.id}  ${result.latencyMs}ms${reason ? `  ${reason}` : ""}`);
}

const passed = results.filter((result) => result.passed).length;
const answered = results.filter((result) => result.code === "ok");
const avgLatency = answered.length
  ? Math.round(answered.reduce((total, result) => total + result.latencyMs, 0) / answered.length)
  : null;
const latencies = answered.map((result) => result.latencyMs).sort((a, b) => a - b);
const p95 = latencies.length ? latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95))] : null;

console.log("\nSummary");
console.log(`  accuracy: ${passed}/${results.length} (${((passed / results.length) * 100).toFixed(1)}%)`);
console.log(`  answered: ${answered.length}/${results.length}`);
console.log(`  avg latency: ${avgLatency === null ? "n/a" : `${avgLatency}ms`}`);
console.log(`  p95 latency: ${p95 === null ? "n/a" : `${p95}ms`}`);
console.log("  cost: not priced here (provider billing not exposed by the route)");

const tagNames = [...new Set(results.flatMap((result) => result.tags))].sort();
if (tagNames.length) {
  console.log("\nPer tag");
  for (const tag of tagNames) {
    const group = results.filter((result) => result.tags.includes(tag));
    const tagPassed = group.filter((result) => result.passed).length;
    const tagLatency = group.filter((r) => r.code === "ok");
    const tagAvg = tagLatency.length
      ? Math.round(tagLatency.reduce((total, result) => total + result.latencyMs, 0) / tagLatency.length)
      : null;
    console.log(
      `  ${tag}: ${tagPassed}/${group.length} (${((tagPassed / group.length) * 100).toFixed(0)}%)  avg ${tagAvg === null ? "n/a" : `${tagAvg}ms`}`,
    );
  }
}

const errorCodes = [...new Set(results.filter((result) => result.code !== "ok").map((result) => result.code))];
if (errorCodes.length) console.log(`\nRoute errors seen: ${errorCodes.join(", ")}`);

if (answered.length === 0) {
  console.log(`\nNo case reached the model. Server said: ${results[0]?.code ?? "unknown"}`);
  process.exit(2);
}
process.exit(passed === results.length ? 0 : 1);
