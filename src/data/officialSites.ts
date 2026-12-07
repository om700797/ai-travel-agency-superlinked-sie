/**
 * Official-site links for the places directory.
 *
 * Every country and Indian state already carries its tourism board URL in
 * places.ts. Cities and single monuments mostly do not, and a row that looks
 * clickable but goes nowhere (the complaint about the UAE page) is worse than no
 * row at all, so each level resolves down to the most specific *official* site:
 *
 *   place's own site  ->  city tourism office  ->  country / state board
 *
 * Only addresses of official authorities are listed here — tourism boards,
 * municipal tourism offices, monument authorities, national park services.
 * A place with no specific entry still gets a working official link from its
 * country or state; nothing is invented and nothing is a search result.
 */
import type { Area, City, Place } from "@/data/places";

/** Key: `${areaSlug}/${citySlug}`. */
const CITY_SITES: Record<string, string> = {
  "uae/dubai": "https://www.visitdubai.com",
  "uae/abu-dhabi": "https://www.visitabudhabi.ae",
  "uae/sharjah": "https://www.visitsharjah.com",
  "saudi-arabia/mecca": "https://www.visitsaudi.com",
  "saudi-arabia/medina": "https://www.visitsaudi.com",
  "saudi-arabia/jeddah": "https://www.visitsaudi.com",
  "saudi-arabia/riyadh": "https://www.visitsaudi.com",
  "nepal/kathmandu": "https://ntb.gov.np/en",
  "nepal/pokhara": "https://ntb.gov.np/en",
  "nepal/namche-bazar": "https://ntb.gov.np/en",
  "sri-lanka/colombo": "https://www.srilanka.travel",
  "sri-lanka/kandy": "https://www.srilanka.travel",
  "sri-lanka/galle": "https://www.srilanka.travel",
  "sri-lanka/sigiriya": "https://www.srilanka.travel",
  "maldives/male": "https://www.visitmaldives.com",
  "maldives/maafushi": "https://www.visitmaldives.com",
  "thailand/bangkok": "https://www.tourismthailand.org",
  "thailand/phuket": "https://www.tourismthailand.org",
  "thailand/chiang-mai": "https://www.tourismthailand.org",
  "thailand/krabi": "https://www.tourismthailand.org",
  "singapore/singapore": "https://www.visitsingapore.com",
  "malaysia/kuala-lumpur": "https://www.malaysia.travel",
  "malaysia/george-town": "https://www.malaysia.travel",
  "malaysia/langkawi": "https://www.malaysia.travel",
  "indonesia/bali": "https://www.indonesia.travel",
  "indonesia/jakarta": "https://www.indonesia.travel",
  "indonesia/yogyakarta": "https://www.indonesia.travel",
  "japan/tokyo": "https://www.gotokyo.org/en/",
  "japan/kyoto": "https://kyoto.travel/en/",
  "japan/osaka": "https://osaka-info.jp/en/",
  "japan/hiroshima": "https://www.japan.travel",
  "france/paris": "https://www.parisjetaime.com/eng/",
  "france/nice": "https://www.france.fr",
  "france/versailles": "https://en.chateauversailles.fr",
  "italy/rome": "https://www.turismoroma.it/en",
  "italy/florence": "https://www.feelflorence.it/en",
  "italy/venice": "https://www.veneziaunica.it/en",
  "italy/milan": "https://www.yesmilano.it/en",
  "united-kingdom/london": "https://www.visitlondon.com",
  "united-kingdom/edinburgh": "https://www.edinburgh.org",
  "united-kingdom/bath": "https://visitbath.co.uk",
  "switzerland/zurich": "https://www.zuerich.com/en",
  "switzerland/lucerne": "https://www.luzern.com/en/",
  "switzerland/interlaken": "https://www.interlaken.ch/en",
  "switzerland/zermatt": "https://www.zermatt.ch/en",
  "usa/new-york": "https://www.nyctourism.com",
  "usa/san-francisco": "https://www.sftravel.com",
  "usa/los-angeles": "https://www.discoverlosangeles.com",
  "usa/las-vegas": "https://www.visitlasvegas.com",
};

/** Key: `${areaSlug}/${citySlug}/${placeSlug}` — monument authorities only. */
const PLACE_SITES: Record<string, string> = {
  "uae/dubai/burj-khalifa": "https://www.burjkhalifa.ae",
  "uae/dubai/dubai-mall": "https://thedubaimall.com",
  "uae/abu-dhabi/louvre-abu-dhabi": "https://www.louvreabudhabi.ae",
  "uae/abu-dhabi/sheikh-zayed-mosque": "https://www.szgmc.gov.ae/en/",
  "uae/sharjah/sharjah-art-museum": "https://www.sharjahmuseums.ae",
  "thailand/bangkok/grand-palace": "https://www.royalgrandpalace.th/en/home",
  "singapore/singapore/gardens-by-the-bay": "https://www.gardensbythebay.com.sg",
  "singapore/singapore/marina-bay-sands": "https://www.marinabaysands.com",
  "malaysia/kuala-lumpur/petronas-towers": "https://www.petronastwintowers.com.my",
  "indonesia/yogyakarta/borobudur": "https://borobudurpark.com",
  "indonesia/yogyakarta/prambanan": "https://borobudurpark.com",
  "france/paris/eiffel-tower": "https://www.toureiffel.paris/en",
  "france/paris/louvre": "https://www.louvre.fr/en",
  "france/versailles/palace-of-versailles": "https://en.chateauversailles.fr",
  "italy/rome/colosseum": "https://colosseo.it/en/",
  "italy/rome/vatican": "https://www.museivaticani.va",
  "italy/florence/uffizi": "https://www.uffizi.it/en",
  "italy/milan/milan-duomo": "https://www.duomomilano.it/en/",
  "italy/milan/last-supper": "https://cenacolovinciano.org",
  "united-kingdom/london/tower-of-london": "https://www.hrp.org.uk/tower-of-london/",
  "united-kingdom/london/british-museum": "https://www.britishmuseum.org",
  "united-kingdom/london/buckingham-palace":
    "https://www.royal.uk/royal-residences-buckingham-palace",
  "united-kingdom/bath/roman-baths": "https://www.romanbaths.co.uk",
  "united-kingdom/edinburgh/edinburgh-castle": "https://www.edinburghcastle.scot",
  "switzerland/interlaken/jungfraujoch": "https://www.jungfrau.ch/en-gb/",
  "usa/new-york/statue-of-liberty": "https://www.nps.gov/stli/index.htm",
  "usa/new-york/empire-state-building": "https://www.esbnyc.com",
  "usa/new-york/central-park": "https://www.centralparknyc.org",
  "usa/san-francisco/alcatraz": "https://www.nps.gov/alca/index.htm",
  "usa/las-vegas/grand-canyon": "https://www.nps.gov/grca/index.htm",
};

export type Official = {
  url: string;
  /** Display text: the host without `www.` or a trailing slash. */
  host: string;
  /** Which level the link came from, so the UI can label it honestly. */
  level: "place" | "city" | "area";
};

/** Areas that predate `officialUrl` in places.ts; still an official board. */
const AREA_FALLBACK: Record<string, string> = {
  ladakh: "https://jandktourism.jk.gov.in",
};

function areaUrl(area: Area): string {
  return area.officialUrl ?? AREA_FALLBACK[area.slug] ?? "https://www.incredibleindia.gov.in";
}

export function hostOf(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
}

export function cityOfficial(area: Area, city: City): Official {
  const specific = CITY_SITES[`${area.slug}/${city.slug}`];
  if (specific) return { url: specific, host: hostOf(specific), level: "city" };
  return { url: areaUrl(area), host: hostOf(areaUrl(area)), level: "area" };
}

export function placeOfficial(area: Area, city: City, place: Place): Official {
  const own = place.officialUrl ?? PLACE_SITES[`${area.slug}/${city.slug}/${place.slug}`];
  if (own) return { url: own, host: hostOf(own), level: "place" };
  return cityOfficial(area, city);
}

export function areaOfficial(area: Area): Official {
  return { url: areaUrl(area), host: hostOf(areaUrl(area)), level: "area" };
}
