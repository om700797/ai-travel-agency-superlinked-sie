import { NextResponse } from "next/server";
import { readPlan } from "@/lib/store";

const esc = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const plan = await readPlan(id);
  if (!plan) {
    return NextResponse.json({ error: { code: "not_found", message: "Itinerary not found" } }, { status: 404 });
  }

  const legBlocks = plan.legs
    .map((leg) => {
      const advice = (leg.advice ?? []).map((line) => `<li>${esc(line)}</li>`).join("");
      const offers = (leg.offers ?? [])
        .map((offer) => {
          const links = (offer.links ?? [])
            .map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`)
            .join(" ");
          return `<tr><td><strong>${esc(offer.title)}</strong><br><span class="muted">${esc(
            offer.detail,
          )}</span></td><td>${esc(offer.operator)}</td><td>${links || '<span class="muted">Advice only</span>'}</td></tr>`;
        })
        .join("");
      return `<section><h2>${leg.step}. ${esc(leg.title)}</h2>
      <p class="muted">${esc(leg.from === leg.to ? `In ${leg.to}` : `${leg.from} &rarr; ${leg.to}`)}</p>
      <p>${esc(leg.description)}</p>
      ${advice ? `<ul class="muted">${advice}</ul>` : ""}
      ${
        offers
          ? `<table><thead><tr><th>Option</th><th>Provider</th><th>Official site</th></tr></thead><tbody>${offers}</tbody></table>`
          : ""
      }</section>`;
    })
    .join("");

  const checklist = (plan.checklist ?? []).map((item) => `<li>${esc(item)}</li>`).join("");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Itinerary ${esc(plan.id)} - ${esc(plan.destinationName)}</title>
<style>
  :root { color-scheme: light; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1b1a17; margin: 0; padding: 48px; background: #fffdf8; }
  h1 { font-size: 34px; margin: 0 0 4px; letter-spacing: -0.5px; }
  h2 { font-size: 18px; margin: 28px 0 4px; border-top: 1px solid #d9c9a3; padding-top: 14px; }
  p, li { line-height: 1.55; margin: 6px 0; }
  a { color: #8a6a24; }
  .muted { color: #6f6759; font-size: 13px; }
  .head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px double #b08b46; padding-bottom: 16px; }
  .brand { font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: #b08b46; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
  th { text-align: left; font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: #8a7a5c; border-bottom: 1px solid #e3d7bd; padding: 6px 8px; }
  td { border-bottom: 1px solid #efe6d4; padding: 8px; vertical-align: top; }
  .notes { font-size: 12px; color: #6f6759; margin-top: 24px; }
  @media print { body { padding: 24px; } section { page-break-inside: avoid; } }
</style></head>
<body>
  <div class="head">
    <div><div class="brand">AI Travel Agency</div><h1>${esc(plan.destinationName)} itinerary</h1>
    <p class="muted">${esc(plan.originName)} to ${esc(plan.destinationName)} &middot; from ${esc(plan.date)} &middot; ${plan.request.nights} nights &middot; ${plan.request.travellers} traveller(s)${plan.request.roundTrip ? " &middot; round trip" : ""}</p></div>
    <div class="brand">${esc(plan.id)}</div>
  </div>
  <p class="muted"><strong>Nothing is booked here</strong> &mdash; this file is a plan only. Tickets, rooms and seats are booked on each provider's official site, and a booking exists only once that provider has issued it.</p>
  ${legBlocks}
  <section><h2>Before you book</h2><ul>${checklist}</ul></section>
  <div class="notes"><strong>Planning only.</strong> ${(plan.notes ?? []).map(esc).join("<br>")}<br>Generated ${esc(new Date(plan.createdAt).toUTCString())}.</div>
</body></html>`;

  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-disposition": `attachment; filename="itinerary-${plan.id}.html"`,
      "cache-control": "no-store",
    },
  });
}
