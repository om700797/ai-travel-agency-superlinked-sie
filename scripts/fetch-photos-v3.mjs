// Fetch bright, recent, uncluttered landscape photos from Wikimedia Commons
// (Unsplash and Pexels both answer 403 to automated requests from this box).
// Selection = Commons "Quality images" first, then plain search, with local
// checks for age, brightness, colour and aspect. Resumable via credits.json.
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";

const UA =
  "AITravelAgencyBot/1.0 (Wikimedia Commons photo import script)";
const OUT = "public/stock-v3";
const API = "https://commons.wikimedia.org/w/api.php";
const WIDTH = 2560;
const PACE = 2500;

const SLOTS = [
  ["taj-mahal", "Taj Mahal Agra reflection pool", "Taj Mahal — daylight, front view", "Taj Mahal"],
  ["golden-temple", "Golden Temple Amritsar Harmandir Sahib", "Amritsar — Golden Temple"],
  ["andaman-beach", "Radhanagar Beach Havelock", "Andaman — beach"],
  ["bali-temple", "Pura Ulun Danu Bratan", "Bali — Ulun Danu Bratan temple"],
  ["bhutan-tiger", "Paro Taktsang monastery", "Bhutan — Paro Taktsang"],
  ["airport-business", "airport terminal departure hall", "Airport — departures hall"],
  ["kedarnath-mandir", "Kedarnath temple", "Kedarnath — temple"],
  ["manali-view", "Manali Himachal mountains", "Manali — valley view"],
  ["manali-valley", "Solang Valley Manali", "Solang valley — Manali"],
  ["kullu-valley", "Kullu valley Beas river", "Kullu — Beas valley"],
  ["gangotri-dham", "Gangotri temple", "Gangotri — temple"],
  ["badrinath-temple", "Badrinath temple", "Badrinath — temple"],
  ["ganga-rafting", "rafting Ganges Rishikesh", "Rishikesh — Ganga rafting"],
  ["varanasi-ghats", "Varanasi ghats Ganges", "Varanasi — ghats"],
  ["rajasthan-fort", "Amber Fort Jaipur", "Jaipur — Amber Fort"],
  ["goa-beach", "Anjuna beach Goa coastline", "Goa — beach", "Anjuna"],
  ["kerala-houseboat", "Kerala houseboat backwaters", "Alleppey — houseboat"],
  ["kerala-backwaters", "Kerala backwaters", "Kerala — backwaters"],
  ["hero-himalaya", "Himalaya snow peaks landscape", "Himalaya — snow peaks"],
  ["bangkok-temple", "Wat Arun Bangkok", "Bangkok — Wat Arun"],
  ["kuala-lumpur", "Petronas Towers", "Kuala Lumpur — Petronas Towers"],
  ["singapore-bay", "Marina Bay Sands Singapore", "Singapore — Marina Bay"],
  ["dubai-skyline", "Dubai skyline", "Dubai — skyline"],
  ["dubai-marina", "Dubai Marina skyline", "Dubai — Marina"],
  ["vietnam-lanterns", "Hoi An lanterns", "Hoi An — lanterns"],
  ["japan-fuji", "Mount Fuji Chureito Pagoda", "Japan — Mount Fuji"],
  ["swiss-alps", "Matterhorn", "Switzerland — Matterhorn"],
  ["maldives-villa", "Maldives resort water villa", "Maldives — overwater villa"],
  ["nepal-everest", "Everest Himalaya", "Nepal — Everest range"],
  ["dal-lake", "Dal Lake Srinagar", "Srinagar — Dal Lake"],
  ["kheerganga", "Parvati valley Himachal", "Parvati valley — Kheerganga trail"],
  ["spiti-valley", "Key Monastery Spiti", "Spiti — Key Monastery"],
  ["ellora-caves", "Ellora Kailasa temple", "Ellora — Kailasa temple"],
  ["vaishno-devi", "Vaishno Devi Bhawan Katra", "Katra — Vaishno Devi"],
  ["shimla-train", "Kalka Shimla railway", "Shimla — toy train"],
  ["family-trip", "tourists Taj Mahal Agra", "Family trip", "Taj"],
  ["friends-travel", "camping Himalaya", "Friends on a road trip", "camp"],
  ["students-group", "hikers Nepal Himalaya trail", "Student trek"],
  ["group-tour-delhi", "India Gate Delhi evening", "Delhi — India Gate", "India Gate"],
  ["honeymoon-bali", "Bali beach Sanur", "Bali — Sanur beach"],
  ["indian-thali", "Indian thali", "Indian thali"],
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
  if (!res.ok) throw new Error(`search ${res.status}`);
  const data = await res.json();
  return Object.values(data?.query?.pages ?? {}).map((p) => ({ title: p.title, info: p.imageinfo?.[0] }));
};

const yearOf = (meta) => {
  const raw = meta?.DateTimeOriginal?.value || meta?.DateTime?.value || "";
  const match = String(raw).match(/(1[89]\d\d|20\d\d)/);
  return match ? Number(match[1]) : 0;
};

const score = async (buffer) => {
  const { channels } = await sharp(buffer).stats();
  const [r, g, b] = channels;
  const lum = r.mean * 0.299 + g.mean * 0.587 + b.mean * 0.114;
  const chroma = Math.max(
    Math.abs(r.mean - g.mean),
    Math.abs(g.mean - b.mean),
    Math.abs(r.mean - b.mean),
  );
  return { lum, chroma };
};

// Plain search only: incategory queries pulled in unrelated files.
const candidatesFor = async ([, query]) => {
  const plain = await search(query);
  const seen = new Set();
  return plain.filter((c) => {
    if (!c.info || seen.has(c.title)) return false;
    seen.add(c.title);
    const { width, height, mime } = c.info;
    return width >= 2400 && width <= 9000 && width > height && /jpeg/.test(mime || "");
  });
};

const trySlot = async (slot) => {
  const [name, query, subject] = slot;
  const candidates = await candidatesFor(slot);
  if (!candidates.length) return { name, error: "no candidate" };
  const must = slot[3] ?? query.split(" ")[0];
  const key = must.toLowerCase();
  const named = candidates.filter((c) => c.title.toLowerCase().includes(key));
  const pool = (named.length ? named : candidates).slice(0, 6);
  for (const cand of pool) {
    const meta = cand.info.extmetadata ?? {};
    if (yearOf(meta) && yearOf(meta) < 1995) continue;
    const url = (cand.info.thumburl || cand.info.url)
      .replace("https://thumb.wikimedia.org/", "https://upload.wikimedia.org/")
      .split("?")[0];
    let res;
    try {
      res = await fetch(url, { headers: { "User-Agent": UA } });
    } catch {
      await sleep(20000);
      continue;
    }
    if (res.status === 429) {
      console.log(`  429 on ${cand.title.slice(0, 48)} — cooling down 240s`);
      await sleep(120000);
      try {
        res = await fetch(url, { headers: { "User-Agent": UA } });
      } catch {
        return { name, error: "throttled" };
      }
      if (res.status === 429) return { name, error: "throttled" };
      if (!res.ok) continue;
    }
    if (!res.ok) continue;
    const raw = Buffer.from(await res.arrayBuffer());
    const { lum, chroma } = await score(raw);
    if (lum < 65 || lum > 244 || chroma < 6) {
      console.log(`  skip ${cand.title.slice(0, 40)} lum=${Math.round(lum)} chroma=${Math.round(chroma)}`);
      continue;
    }
    const file = `${OUT}/${name}.jpg`;
    await sharp(raw).rotate().resize({ width: WIDTH, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(file);
    return {
      file: `/stock-v3/${name}.jpg`,
      name,
      subject,
      title: cand.title,
      artist: stripHtml(meta.Artist?.value) || "Unknown photographer",
      license: stripHtml(meta.LicenseShortName?.value) || "See source page",
      licenseUrl: meta.LicenseUrl?.value || "https://commons.wikimedia.org/wiki/Commons:Licensing",
      source: cand.info.descriptionurl,
      originalWidth: cand.info.width,
      lum: Math.round(lum),
      chroma: Math.round(chroma),
    };
  }
  return { name, error: "no candidate passed the brightness/age checks" };
};

const manifestPath = `${OUT}/credits.json`;
let done = existsSync(manifestPath) ? JSON.parse(await readFile(manifestPath, "utf8")) : [];
done = done.filter((d) => !d.error);
const saved = () => new Set(done.map((d) => d.name));
await mkdir(OUT, { recursive: true });

const persist = () => writeFile(manifestPath, JSON.stringify(done, null, 2));

for (let round = 1; round <= 14; round++) {
  const have = saved();
  const pending = SLOTS.filter((s) => !have.has(s[0]));
  if (!pending.length) break;
  console.log(`--- round ${round}: ${pending.length} left`);
  let throttled = false;
  for (const slot of pending) {
    if (saved().has(slot[0])) continue;
    if (throttled) break;
    const result = await trySlot(slot);
    if (result.error === "throttled") {
      console.log(`MISS ${slot[0]}: throttled — pausing run`);
      throttled = true;
      break;
    }
    if (result.error) {
      console.log(`MISS ${slot[0]}: ${result.error}`);
    } else {
      done.push(result);
      await persist();
      console.log(`OK ${slot[0]} ${result.originalWidth}px lum=${result.lum}`);
    }
    await sleep(PACE);
  }
  if (throttled) await sleep(180000);
}

console.log(`done: ${saved().size}/${SLOTS.length}`);
