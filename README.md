Workflow: The travel desk job of turning a spoken trip wish into a typed plan and the right page — today it takes an agent, a search box and a booking site; here one desk does it.
Input: A chat or voice sentence in Hindi, Hinglish or English, e.g. "mujhe december me 5 din ke liye Jaipur jana hai, 4 log, budget 50000".
Action: SIE extracts the typed trip fields (with per-field confidence) and reranks the site's real destination catalogue; Zarvis then controls only public site UI (navigate, click, search, fill the planner, scroll, open a place) through Gemini function calling. Booking and payment stay on official provider sites.
Proof: Live `GET /api/sie/health` and `POST /api/sie/trip` responses carry the model ids and latency (`extractMs`, `rerankMs`), the test suite covers the parser and the action whitelist, and `docs/USER_REQUIREMENTS.md` tracks product status.

# Safar — the AI travel desk for India and the world

A Next.js 15 travel directory and planner. India comes first, then the world;
every booking link goes to an official provider; the site never takes payment,
invents a fare, a rating or a review.

## Superlinked SIE (real calls, no mocks)

| Task | Model | Where |
| --- | --- | --- |
| Extract trip fields from Hindi / Hinglish / English | `urchade/gliner_multi-v2.1` | `src/lib/sie.ts` → `extractTrip()` |
| Rerank the real destination catalogue | `Qwen/Qwen3-Reranker-4B` | `src/lib/sie.ts` → `rankDestinations()` |
| Live proof | both | `src/app/api/sie/health/route.ts` |
| Trip card + matches for the panel | both | `src/app/api/sie/trip/route.ts` |
| Typed card, scores, threshold, catalogue | — | `src/lib/sie.ts` |
| Gemini tool-calling whitelist | `gemini-3.5-flash-lite` | `src/lib/zarvisAgent.ts`, `src/app/api/chat/route.ts` |
| Panel UI (trip card, badges, action log) | — | `src/components/ZarvisPanel.tsx` |

The SDK is `@superlinked/sie-sdk` and the key is read only on the server from
`SIE_API_KEY`. If the key is missing the routes answer `503 not_configured`;
if SIE fails the error is returned as-is. If the best reranker score is under
`SIE_MATCH_THRESHOLD` (0.35) the result says `confident: false` and Zarvis asks
instead of guessing. A value taken from the text by a rule is marked
`source: "rule"` with score `0` — confidence is never invented.

```bash
curl -s https://<your-site>/api/sie/health | jq
curl -s -X POST https://<your-site>/api/sie/trip \
  -H 'Content-Type: application/json' \
  -d '{"text":"mujhe december me 5 din ke liye Jaipur jana hai, 4 log, budget 50000"}' | jq
```

The second call returns `tripCard`, `matches` with real scores, `models` and
`latency`. With Zarvis open, the same call fills the trip card, the planner
fields (`zarvis-planner-seed` → `src/lib/zarvisPlannerSeed.ts`) and the answer
context.

## Zarvis tools (public UI only)

`navigate(path)`, `click(label)`, `search(query)`, `fill_planner(fields)`,
`scroll_to(section)`, `open_place(name)`. The server validates every action
against a whitelist (`src/lib/zarvisAgent.ts`) before the browser sees it, and
the panel shows each step ("Opening /india", "Clicked Open menu"). Booking,
payment, login and account actions are refused with a request for the owner's
confirmation.

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npx tsc --noEmit
npx eslint src tests
npx vitest run
npm run build
node tests/smoke.mjs 3000
```

## Environment

| Name | Used by |
| --- | --- |
| `SIE_API_KEY` | `/api/sie/*`, `src/lib/sie.ts` (server only) |
| `GEMINI_API_KEY` | `/api/zarvis-token` (Live voice), `/api/chat` agent mode |
| `MERCURY_API_KEY` | `/api/chat` chat mode |

`GET /api/chat` reports `configured`, `mercuryConfigured`, `agentConfigured`
and `sieConfigured` so a deployment can be checked without exposing a key.

## How it compares

The closest products are MakeMyTrip's and Tripadvisor-style AI planners and
Google Gemini's travel planning. They are strong at generic itineraries. This
desk handles what they do not: Hindi, Hinglish and English voice or chat
turned into typed fields with per-field confidence, matches restricted to this
site's own reviewed catalogue, an explicit "no confident match" instead of a
plausible guess, and an assistant that may only touch public navigation while
every booking stays on the official provider.

## Licence

MIT — see `LICENSE`. Copyright 2026 Abhay Singh.

Superlinked has permission to republish this project as an example.
