// Re-fetch only the weak slots of public/stock-v3 from Wikimedia Commons, at a
// slow pace, using fresh queries and skipping photos already in the manifest.
// Resumable: every success is written to credits.json immediately.
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";

const UA =
  "AITravelAgencyBot/1.0 (Wikimedia Commons photo import script)";
const OUT = "public/stock-v3";
const API = "https://commons.wikimedia.org/w/api.php";
const WIDTH = 2560;
const PACE = 9000;
const COOL = 300000;

// name, [queries], subject, must-in-title token, optional existing title to avoid
// name, queries, subject, must-in-title, reject-in-title tokens
const SLOTS = [
  ["kedarnath-mandir", ["Kedarnath temple front view", "Kedarnath Mandir Uttarakhand", "Kedarnath temple facade"], "Kedarnath — temple", "kedarnath", ["crowd", "yatra"]],
  ["badrinath-temple", ["Badrinath temple Uttarakhand", "Badrinath Dham temple", "Badrinath temple facade"], "Badrinath — temple", "badrinath", ["dwarahat", "group of temples"]],
  ["bangkok-temple", ["Wat Arun prang Bangkok", "Wat Arun Bangkok", "Wat Arun temple Thailand"], "Bangkok — Wat Arun", "arun", ["wat pho"]],
  ["ganga-rafting", ["Ganga rafting Rishikesh", "white water rafting Ganga", "rafting expedition Ganges"], "Rishikesh — Ganga rafting", "raft", ["camp", "banks"], 4],
  ["airport-business", ["airport departure lounge interior", "airport terminal walkway", "airport terminal interior passengers"], "Airport — departures hall", "airport", ["decoration"]],
  ["ellora-caves", ["Kailasa Temple Ellora", "Ellora Cave 16 temple", "Ellora caves panorama"], "Ellora — Kailasa temple", "ellora", ["gajalakshmi", "relief", "panel"]],
];

const stripHtml = (s) =>
  String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const search = async (query) => {
  const url = new URL(API);
  url.search = new URLSearchParams({
    format: "json",
    action: "query",
    generator: "search",
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: "6",
    gsrlimit: "30",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
  }).toString();
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (res.status === 429) return { throttled: true };
  if (!res.ok) throw new Error(`search ${res.status}`);
  const data = await res.json();
  return {
    pages: Object.values(data?.query?.pages ?? {}).map((p) => ({ title: p.title, info: p.imageinfo?.[0] })),
  };
};

const yearOf = (meta) => {
  const raw = meta?.DateTimeOriginal?.value || meta?.DateTime?.value || "";
  const match = String(raw).match(/(1[89]\d\d|20\d\d)/);
  return match ? Number(match[1]) : 0;
};

const score = async (buffer) => {
  const { channels } = await sharp(buffer).toColourspace("srgb").flatten({ background: "#fff" }).stats();
  const [r, g, b] = channels.length >= 3 ? channels : [channels[0], channels[0], channels[0]];
  const lum = r.mean * 0.299 + g.mean * 0.587 + b.mean * 0.114;
  const chroma = Math.max(
    Math.abs(r.mean - g.mean),
    Math.abs(g.mean - b.mean),
    Math.abs(r.mean - b.mean),
  );
  return { lum, chroma };
};

const manifestPath = `${OUT}/credits.json`;
const manifest = existsSync(manifestPath) ? JSON.parse(await readFile(manifestPath, "utf8")) : [];
const usedTitles = new Set(manifest.map((d) => d.title).filter(Boolean));
await mkdir(OUT, { recursive: true });

const targets = process.argv.slice(2);
const slots = targets.length ? SLOTS.filter((s) => targets.includes(s[0])) : SLOTS;
const report = [];

for (const [name, queries, subject, must, reject = [], minChroma = 9] of slots) {
  const current = manifest.find((d) => d.name === name);
  const previousTitle = current?.title;
  console.log(`\n### ${name} (current: ${previousTitle ?? "none"})`);
  let done = false;
  for (const query of queries) {
    if (done) break;
    let res;
    try {
      res = await search(query);
    } catch (err) {
      console.log(`  search failed: ${err.message}`);
      await sleep(PACE);
      continue;
    }
    if (res.throttled) {
      console.log(`  search throttled — cooling ${COOL / 1000}s`);
      await sleep(COOL);
      continue;
    }
    const candidates = res.pages.filter((c) => {
      if (!c.info) return false;
      const { width, height, mime } = c.info;
      if (!(width >= 2400 && width <= 9000 && width > height && /jpeg/.test(mime || ""))) return false;
      if (usedTitles.has(c.title) || c.title === previousTitle) return false;
      const lower = c.title.toLowerCase();
      if (!lower.includes(must.toLowerCase())) return false;
      if (reject.some((t) => lower.includes(t))) return false;
      const y = yearOf(c.info.extmetadata ?? {});
      return !y || y >= 2005;
    });
    console.log(`  "${query}" → ${candidates.length} candidates`);
    for (const cand of candidates.slice(0, 5)) {
      const meta = cand.info.extmetadata ?? {};
      const url = (cand.info.thumburl || cand.info.url)
        .replace("https://thumb.wikimedia.org/", "https://upload.wikimedia.org/")
        .split("?")[0];
      let dl;
      try {
        dl = await fetch(url, { headers: { "User-Agent": UA } });
      } catch {
        await sleep(PACE);
        continue;
      }
      if (dl.status === 429) {
        console.log("  download throttled — cooling 300s");
        await sleep(COOL);
        continue;
      }
      if (!dl.ok) {
        await sleep(PACE);
        continue;
      }
      const raw = Buffer.from(await dl.arrayBuffer());
      const { lum, chroma } = await score(raw);
      const ok = lum >= 95 && lum <= 235 && chroma >= minChroma;
      console.log(`    ${ok ? "try" : "skip"} lum=${Math.round(lum)} chroma=${Math.round(chroma)} ${cand.title.slice(0, 60)}`);
      if (ok) {
        const file = `${OUT}/${name}.jpg`;
        await sharp(raw).rotate().resize({ width: WIDTH, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(file);
        const entry = {
          file: `/stock-v3/${name}.jpg`,
          name,
          subject,
          title: cand.title,
          artist: stripHtml(meta.Artist?.value) || "Unknown photographer",
          license: stripHtml(meta.LicenseShortName?.value) || "See source page",
          licenseUrl: meta.LicenseUrl?.value || "https://commons.wikimedia.org/wiki/File:Licensing",
          source: cand.info.descriptionurl,
          originalWidth: cand.info.width,
          lum: Math.round(lum),
          chroma: Math.round(chroma),
        };
        const idx = manifest.findIndex((d) => d.name === name);
        if (idx >= 0) manifest[idx] = entry;
        else manifest.push(entry);
        usedTitles.add(cand.title);
        await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
        console.log(`    REPLACED ${name} ← ${cand.title.slice(0, 60)} (${cand.info.width}px)`);
        report.push({ name, title: cand.title, width: cand.info.width, lum: Math.round(lum) });
        done = true;
        break;
      }
      await sleep(PACE);
    }
    if (!done) await sleep(PACE);
  }
  if (!done) {
    console.log(`  no replacement for ${name}`);
    report.push({ name, error: "no replacement" });
  }
}

await writeFile("/tmp/refetch-report.json", JSON.stringify(report, null, 2));
console.log(`\nreplaced: ${report.filter((r) => !r.error).length}/${slots.length}`);
