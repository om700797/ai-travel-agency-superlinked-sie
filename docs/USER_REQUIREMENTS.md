# User requirements (all instructions since Nov 27) - follow this on every run
Status: DONE / IN PROGRESS / PENDING / VERIFY (built but not checked live) / DROPPED. Update the status when something changes. Never delete an item.

## 1. UI / layout
- [DONE] Fix the starting interface, make it world-class like the best travel sites. New "Safar Console" design (cream / gold / charcoal).
- [DONE] Golden theme, remove red.
- [DONE] Menu has Flights, Cabs, Buses, Bike/Ride, Hotels, Packages, Documents, Guide, Wonders, Services.
- [DONE] Left-corner/Services section: Plan, Train, Bus, Cab, Hotels, each redirecting to official sites only. - Live check 29 Nov: the drawer now opens with a "Plan — ghar se ghar tak, 7 legs" entry linking to the site's own /plan (Hindi "प्लान — घर से घर तक, 7 लेग", checked at 390), then Cab & bike, Train, Bus, Hotels and Flights split by country, official redirect links only.
- [DONE] Country section: for each country, its local services, redirect only. - Live check 28 Nov: each services group lists countries (India, UAE, Thailand, ...) with official links.
- [DONE] Remove the section on the front page and keep it in the menu. - Home is hero + band only; the services list lives in the drawer.
- [DONE] Destination hero: photo clean, NO text/banner/overlay on the photo, title/chips/info BELOW the photo, no gold button (quiet text links only). All 24 destinations and itinerary pages. Check 1280 and 390. - All 24 + itinerary heroes use the photo's own aspect ratio; credit line sits directly under the photo, title/region/chips on cream below, only text links (Trip plan dekho / Hotels dekho). Checked 1280 and 390, EN and HI: no overflow, 0 clipped, 0 overlaps, 0 low contrast.
- [DONE] Taj hero: full picture, uncropped (aspect ratio of the photo), close front view (capture2805 photo). - Superseded by the user's own upload: the hero photo is now the AI Taj (2560x3840, 0.6667), not capture2805. The desktop plate is capped at 780px tall and 520px wide (its own ratio, so no silver gutter); at 390 the plate is 390 wide x 585 tall at the photo's ratio, so the whole picture fills the phone width, nothing cut, no drift. 29 Nov: a wide 16:9 upload (`/wonders/taj-mahal-wide.jpg`) now fills the full page width from 768px up (1280 -> 1280x720, no gutter, no crop); below 768px the portrait upload stays whole and full width. One `<picture>` source per breakpoint. Checked live 29 Nov at 1280 and 390: no overflow, 0 clipped, 0 overlaps, 0 low contrast.
- [DONE] Hindi / English toggle in a small corner control.
- [PENDING] Other languages through Google Translate integration (not built).
- [DONE] Currency converter in the menu with real-time world rates (needs a real rate source, no invented rates). - Source is the Exchange Rate API (open.er-api.com), approved by the user. Live check 30 Nov QA, 1280 and 390: the converter opens with real rates (1 USD = 93.153 INR, "Rates last updated: Nov 30, 2026, 12:02 AM"), no error, no invented figure; tests cover INR/USD/EUR/GBP/AED/SAR/THB/SGD.
- [PENDING] AI chatbot (Mercury) built, no key entered. Key decision is the user's.
- [PENDING] Zarvis active in the menu, built, no key entered. The APK was to be a link mode.

## 2. Effects / motion
- [IN PROGRESS] 3D hero. [PENDING] Whole site 3D, Apple-website feel. - Recoloured 29 Nov: the globe, rings, plane, route arcs and bus now take the site palette (pink accent, green nodes, silver surfaces) from `src/components/hero3d/palette.ts`, shared by the WebGL scene and its SVG poster; no gold or yellow hex is left in `src`. 30 Nov QA: no `<canvas>`/WebGL hero is mounted on any page any more — `HeroStage` is imported nowhere after the India-first home; restoring it is your design decision.
- [DONE] Professional click sound on every click (Apple feel), with a mute toggle.
- [PENDING] Smooth glitter effect on the site. - The sparkle CSS (`.s-hero--front::after`) belongs to the old hero and no live element uses it, so nothing glitters on the current pages.
- [PENDING] Live emoji icons for Plan, Bus and the rest. - Icons are SVG line icons; no emoji icon is rendered anywhere.
- [DONE] Taj hero: slow subtle Ken Burns zoom/pan (user said "moving picture"); respect prefers-reduced-motion. - All destination/itinerary heroes drift 1.0 -> 1.06 over 26s, alternate; `prefers-reduced-motion: reduce` turns it off. Live check 29 Nov: two 1280 screenshots of the Agra hero taken about five seconds apart differ in the hero pixels (14,621 pixels, RMSE 0.0007), i.e. the drift is rendering, not a still image.
- [DROPPED] Veo 3 / Flow video clips (AI pictures dropped).

## 3. Photos
- [IN PROGRESS] All photos real (Wikimedia/Pexels/Unsplash), nothing AI, no Gemini logo, nothing labelled AI. - 30 Nov QA: not true any more. 24 of the 49 entries on /credits are AI-generated images (`/stock-v4/`, e.g. `amber-fort-1600.jpg`) and the "AI-generated image (Gemini)" label is rendered on destination cards, city pages and /credits. Not replaced in this run: your last steps said no new photos and the deploy is at 57.6/60 MB. Your call: swap them for real Wikimedia photos, or drop those cards back to text/icon.
- [PENDING] Many destination photos (Jaipur, Goa and others) are still older Wikimedia photos and some are dull. User wants bright, 4K-class, "dil khush" photos (mountains, valleys, Taj beauty). Needs the user's yes to replace them.
- [DONE] Taj: capture2805 photo as Agra hero and home Agra card; Milton Das photo as the /wonders Taj card; credits for both on /credits. - Superseded: the user replaced both with the uploaded AI Taj, then asked for the unused Pexels Taj entries (capture2805, Milton Das) to be removed from /credits. Both are gone from the credit list; the AI Taj is listed once as "AI-generated image"; /credits now reads 49 images (41 stock + 7 wonder photos + the wide AI Taj), each file once.
- [DONE] Seven Wonders section with 8 real photos, a page per wonder, UNESCO links, credits.
- [DONE] /credits page lists photographer, source link and licence for every photo.

## 4. Copy / language
- [DONE] Hinglish copy across the site.
- [DONE] Planner follows the site language. - /plan wizard, its result block and the trip facts line were hardcoded English; they now come from `plan.wizard.*` / `plan.result.*` in `src/i18n/messages/{en,hi}.json` and re-render on the language switch without a reload. Dates use the locale (`23 दिस॰ 2026` in Hindi). Checked 2 Dec on the production build at 1280 and 390: 0 clipped, 0 overlaps, 0 low contrast, no page errors. Still English by design: the generated leg text/advice from `src/lib/pricing.ts` and the destination taglines, which are content, not labels.
- [RULE] No demo feel. Real, practical, travel-first wording.

## 5. Data / no fake data
- [DONE] No invented prices, ratings or "live" claims. Hotels show "Price provider site par dekho". Remove any other unsourced figure.
- [DONE] Redirect-only to official provider sites. No booking on our site. No API/MCP for travel data. Keep it simple.
- [DONE] Trains redirect to the IRCTC official site. Cabs: Ola, Uber, Rapido and other ride sites by redirect.
- [DONE] Directories: /flights, /trains, /buses (222 official bus sites), /cars (157), /hotels (281), /packages.
- [PENDING] Real-time flight/bus/train status for visitors. Flight status stays as is; the old Aviationstack key is not re-added. User decision open.
- [RULE] Verify every link domain and title before use. Never guess a URL.
- [RULE] API keys never go in chat, code or client.

## 6. Menus / sections
- [DONE] Seven Wonders menu item ("Wonders") and page.
- [DONE] Header on one line at 1280.
- [DONE] Ola link that went to eBay: all links re-checked. - Ola points to https://www.olacabs.com/ (provider card and /cars directory); no ebay host anywhere in src.
- [PENDING] Travel plugin "skills" (Expedia and others) to add to the site: not built.

- [VERIFY] Flight supplier and UPI sandbox adapters: built and unit-tested, no credentials on this computer so every call answers `not_configured`. - `src/lib/integrations/*` + `/api/integrations/flights/search`, `/api/integrations/upi/intents`, `/api/webhooks/flights`, `/api/webhooks/upi`, `/api/integrations/status`, contract in `openapi.yaml`. HMAC-signed webhooks, 300 s window, event-id de-duplication, Idempotency-Key on UPI intents (201 + `Idempotency-Replayed` on retry, 409 on a reused key with a different body). Nothing is charged or booked; the site keeps sending people to official provider sites.
- [DONE] Char Dham card had no links: now opens Badrinath and Rameswaram place pages plus the Uttarakhand tourism board, with a line saying the four Dhams sit in four states and each authority publishes its own dates.
- [DONE] 100 Indian + 100 global site benchmark with actual URLs: `docs/BENCHMARKS.md`. - Every homepage recorded; `—` where a public homepage could not be confirmed rather than a guessed domain. The workspace allowlist blocks all of those hosts, so no page there was re-fetched on 2 Dec: the file records addresses and adopted patterns, never a live score.

## 7. Dislikes (never do)
- Text, banner or overlay over the main subject of a photo.
- The gold filled button ("Is trip ka plan banao"). No gold filled buttons in heroes.
- Red colour. Dull, small, far-away or demo-looking photos. AI-generated pictures. The Gemini logo.
- Dummy or fake data, fake prices. Copying others; the goal is to be the best, not a clone.
- Cropped Taj. Dark, dim heroes.
