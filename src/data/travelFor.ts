/**
 * Traveller categories: who is going, and which real places already in
 * `places.ts` suit that kind of trip.
 *
 * Rules this file follows:
 * - A pick is only a reference into `places.ts` (state/city/place or
 *   country/city/place). The page resolves it to the place's own name,
 *   description and link, so nothing here can invent a place.
 * - `why` is one short practical line about how that place is visited.
 *   No price, rating, review, counter or "best" claim is stored.
 * - No photo is attached: cards stay text and icon only.
 */

import { indiaCityBySlug, worldCityBySlug, type Area, type City, type Place } from "./places";

export type PlaceRef =
  | { scope: "india"; state: string; city: string; place: string }
  | { scope: "world"; country: string; city: string; place: string };

export type CategoryPick = { ref: PlaceRef; why: string };

export type TravelCategory = {
  slug: TravelCategorySlug;
  icon: "clock" | "users" | "spark" | "idcard" | "calendar" | "compass" | "globe" | "shield" | "pin";
  picks: CategoryPick[];
  /** Shows the travel-insurance reference that points at /insurance. */
  insurance?: boolean;
  /** Number of checklist steps rendered for a plan-my-trip category. */
  planSteps?: number;
};

export type TravelCategorySlug =
  | "seniors"
  | "couples"
  | "honeymoon"
  | "students"
  | "business"
  | "families"
  | "solo"
  | "adventure"
  | "women-solo"
  | "budget";

const inRef = (state: string, city: string, place: string): PlaceRef => ({
  scope: "india",
  state,
  city,
  place,
});

const wRef = (country: string, city: string, place: string): PlaceRef => ({
  scope: "world",
  country,
  city,
  place,
});

export const TRAVEL_CATEGORIES: TravelCategory[] = [
  {
    slug: "seniors",
    icon: "clock",
    insurance: true,
    picks: [
      { ref: inRef("rajasthan", "jaipur", "city-palace"), why: "One walled complex of courtyards and museum halls, entered from the old city." },
      { ref: inRef("rajasthan", "udaipur", "lake-pichola"), why: "The lake, ghats and palace sit within a few minutes of each other." },
      { ref: inRef("kerala", "alappuzha", "backwater-houseboats"), why: "The backwaters are seen from the boat itself; no walking between stops." },
      { ref: inRef("uttarakhand", "nainital", "naini-lake"), why: "The town circles a small lake, with a level road along the water." },
      { ref: inRef("punjab", "amritsar", "golden-temple"), why: "A level complex around the tank, with the langar hall inside it." },
      { ref: inRef("goa", "old-goa", "basilica-bom-jesus"), why: "The basilica and the cathedral face each other across one square." },
      { ref: inRef("karnataka", "mysuru", "mysore-palace"), why: "Palace and gardens in one compound, with the city spread around it." },
      { ref: wRef("switzerland", "lucerne", "chapel-bridge"), why: "A covered wooden bridge over the river, in the middle of the old town." },
      { ref: wRef("singapore", "singapore", "gardens-by-the-bay"), why: "Level paths through the gardens, with the glasshouses alongside." },
      { ref: wRef("uae", "dubai", "dubai-mall"), why: "One indoor complex, with the fountain and lake just outside it." },
    ],
  },
  {
    slug: "couples",
    icon: "users",
    picks: [
      { ref: inRef("rajasthan", "udaipur", "city-palace-udaipur"), why: "Palace terraces over the lake, with the old town below." },
      { ref: inRef("jammu-and-kashmir", "srinagar", "dal-lake"), why: "Shikara rides and houseboats on the water, the gardens along the shore." },
      { ref: inRef("kerala", "munnar", "tea-museum"), why: "Tea estates on the slopes, with the museum and factory in one place." },
      { ref: inRef("goa", "palolem", "palolem-beach"), why: "A curved bay with the beach road running behind it." },
      { ref: inRef("himachal-pradesh", "manali", "old-manali"), why: "Village lanes and cafés on the quieter bank of the river." },
      { ref: wRef("indonesia", "bali", "ubud"), why: "Rice terraces and temple streets in one inland town." },
      { ref: wRef("thailand", "krabi", "railay"), why: "A beach reached only by boat, with the cliffs above it." },
      { ref: wRef("italy", "venice", "grand-canal"), why: "The whole city read from the water, by vaporetto or gondola." },
      { ref: wRef("france", "paris", "montmartre"), why: "Hilltop squares and small streets above the city." },
      { ref: wRef("japan", "kyoto", "arashiyama"), why: "The bamboo grove and the riverbank in one district." },
    ],
  },
  {
    slug: "honeymoon",
    icon: "spark",
    planSteps: 5,
    picks: [
      { ref: inRef("rajasthan", "udaipur", "lake-pichola"), why: "Lake, palace and old town within walking distance of each other." },
      { ref: inRef("jammu-and-kashmir", "srinagar", "dal-lake"), why: "A houseboat stay on the lake, with the Mughal gardens nearby." },
      { ref: inRef("kerala", "alappuzha", "backwater-houseboats"), why: "A night on the water through the backwater canals." },
      { ref: inRef("rajasthan", "jaisalmer", "sam-sand-dunes"), why: "Desert camp and dunes outside the fort city." },
      { ref: inRef("goa", "palolem", "palolem-beach"), why: "A quiet bay at the southern end of the coast." },
      { ref: wRef("maldives", "maafushi", "maafushi-snorkelling"), why: "A house reef off a local island, reached by boat." },
      { ref: wRef("indonesia", "bali", "tegallalang"), why: "Terraced rice fields with the temple streets of Ubud close by." },
      { ref: wRef("switzerland", "interlaken", "jungfraujoch"), why: "A mountain railway from the town up to the glacier saddle." },
      { ref: wRef("italy", "venice", "grand-canal"), why: "Canals and bridges through a city built on the water." },
      { ref: wRef("france", "nice", "promenade-des-anglais"), why: "A seafront walk with the old town directly behind it." },
    ],
  },
  {
    slug: "students",
    icon: "idcard",
    picks: [
      { ref: inRef("maharashtra", "aurangabad", "ajanta-caves"), why: "Buddhist cave paintings cut into a gorge, reached from Aurangabad." },
      { ref: inRef("maharashtra", "aurangabad", "ellora-caves"), why: "Cave temples of three faiths on one hillside." },
      { ref: inRef("karnataka", "hampi", "vittala-temple"), why: "A ruined city spread over a boulder landscape, walked or cycled." },
      { ref: inRef("uttar-pradesh", "varanasi", "sarnath"), why: "The deer park and stupa where the first sermon is placed." },
      { ref: inRef("punjab", "amritsar", "jallianwala-bagh"), why: "A memorial garden in the middle of the old city." },
      { ref: inRef("west-bengal", "kolkata", "indian-museum"), why: "A large museum of art, archaeology and natural history." },
      { ref: inRef("rajasthan", "jodhpur", "mehrangarh"), why: "A fort above the blue city, with the old town below it." },
      { ref: wRef("japan", "tokyo", "shibuya-crossing"), why: "The scramble crossing and the streets around the station." },
      { ref: wRef("france", "paris", "louvre"), why: "One museum, entered from the pyramid courtyard." },
      { ref: wRef("italy", "rome", "colosseum"), why: "The amphitheatre and the forum in one archaeological park." },
    ],
  },
  {
    slug: "business",
    icon: "calendar",
    insurance: true,
    picks: [
      { ref: inRef("maharashtra", "mumbai", "csmt"), why: "The heritage station at the head of the old commercial district." },
      { ref: inRef("karnataka", "bengaluru", "cubbon-park"), why: "A central park with the museum and high court on its edge." },
      { ref: inRef("delhi", "new-delhi", "humayuns-tomb"), why: "A Mughal garden tomb south-east of the central district." },
      { ref: inRef("west-bengal", "kolkata", "victoria-memorial"), why: "The marble memorial and its grounds in the middle of the city." },
      { ref: inRef("tamil-nadu", "chennai", "fort-st-george"), why: "The old fort and museum in the city's first settlement." },
      { ref: inRef("rajasthan", "jaipur", "jantar-mantar"), why: "The observatory beside the city palace, in the walled centre." },
      { ref: wRef("singapore", "singapore", "marina-bay-sands"), why: "The bayfront complex with the gardens and promenade around it." },
      { ref: wRef("uae", "dubai", "dubai-marina"), why: "A waterfront district walked along one continuous promenade." },
      { ref: wRef("japan", "tokyo", "tokyo-skytree"), why: "A tower and observation decks above the Sumida river." },
      { ref: wRef("united-kingdom", "london", "big-ben"), why: "The Parliament buildings on the river, beside Westminster bridge." },
    ],
  },
  {
    slug: "families",
    icon: "users",
    picks: [
      { ref: inRef("uttar-pradesh", "agra", "taj-mahal"), why: "One monument and garden, entered through the great gate." },
      { ref: inRef("uttarakhand", "nainital", "tiffin-top"), why: "A hilltop viewpoint reached by ropeway from the town." },
      { ref: inRef("goa", "calangute", "calangute-beach"), why: "A wide beach with the town and its shops directly behind it." },
      { ref: inRef("kerala", "thekkady", "periyar-sanctuary"), why: "A wildlife sanctuary visited by boat on its lake." },
      { ref: inRef("karnataka", "mysuru", "brindavan-gardens"), why: "Terraced gardens with a musical fountain in the evening." },
      { ref: inRef("andaman-and-nicobar", "swaraj-dweep", "radhanagar-beach"), why: "A long beach reached by ferry from Port Blair." },
      { ref: inRef("tamil-nadu", "ooty", "botanical-gardens"), why: "A large garden in the middle of the hill town." },
      { ref: wRef("singapore", "singapore", "sentosa"), why: "An island of beaches and attractions reached by cable car." },
      { ref: wRef("uae", "dubai", "dubai-mall"), why: "An indoor complex with the aquarium and fountain outside." },
      { ref: wRef("switzerland", "interlaken", "lake-brienz"), why: "A lake with steamer piers along the shore." },
    ],
  },
  {
    slug: "solo",
    icon: "globe",
    picks: [
      { ref: inRef("himachal-pradesh", "dharamshala", "triund"), why: "A day's walk up from McLeod Ganj, with the ridge camp at the top." },
      { ref: inRef("himachal-pradesh", "manali", "old-manali"), why: "Guesthouse lanes and cafés on the far bank of the Beas." },
      { ref: inRef("rajasthan", "pushkar", "pushkar-lake"), why: "Ghats and temples around a small lake, with the bazaar beside it." },
      { ref: inRef("uttarakhand", "rishikesh", "laxman-jhula"), why: "The suspension bridge over the Ganga, with the ashrams along both banks." },
      { ref: inRef("kerala", "kochi", "fort-kochi"), why: "A walkable old quarter of churches, warehouses and cafés." },
      { ref: inRef("karnataka", "gokarna", "om-beach"), why: "A beach reached on foot over the headland from town." },
      { ref: inRef("maharashtra", "mumbai", "marine-drive"), why: "The seafront curve of the city, walked at any hour." },
      { ref: wRef("thailand", "chiang-mai", "old-city"), why: "A moated old town of temples and lanes, mostly walked." },
      { ref: wRef("japan", "kyoto", "fushimi-inari"), why: "A shrine path of torii gates up the hillside." },
      { ref: wRef("nepal", "pokhara", "phewa-lake"), why: "A lakeside town with boats, and the Annapurna range behind it." },
    ],
  },
  {
    slug: "adventure",
    icon: "compass",
    picks: [
      { ref: inRef("uttarakhand", "rishikesh", "ganga-rafting"), why: "Rafting stretches on the Ganga below Rishikesh." },
      { ref: inRef("himachal-pradesh", "kaza", "chandratal"), why: "A high lake in Spiti, reached by road over the Kunzum pass." },
      { ref: inRef("ladakh", "nubra-valley", "hunder-dunes"), why: "Cold-desert dunes below the Karakoram, reached from Leh." },
      { ref: inRef("ladakh", "pangong", "pangong-tso"), why: "A high salt lake along the Chang La road." },
      { ref: inRef("himachal-pradesh", "manali", "solang-valley"), why: "A valley above Manali used for paragliding and skiing." },
      { ref: inRef("jammu-and-kashmir", "gulmarg", "apharwat-peak"), why: "The gondola climbs from Gulmarg towards the Apharwat ridge." },
      { ref: inRef("himachal-pradesh", "dharamshala", "triund"), why: "A ridge walk above the Kangra valley." },
      { ref: wRef("nepal", "namche-bazar", "everest-base-camp"), why: "The Khumbu trail through Namche to the base camp." },
      { ref: wRef("switzerland", "zermatt", "matterhorn"), why: "Alpine trails around the car-free village below the peak." },
      { ref: wRef("switzerland", "lucerne", "mount-pilatus"), why: "A cogwheel railway and cable car up the mountain." },
    ],
  },
  {
    slug: "women-solo",
    icon: "shield",
    picks: [
      { ref: inRef("kerala", "kochi", "fort-kochi"), why: "A compact old quarter, walked between the waterfront and the cafés." },
      { ref: inRef("rajasthan", "udaipur", "city-palace-udaipur"), why: "Palace, ghats and old town within a short distance." },
      { ref: inRef("himachal-pradesh", "manali", "old-manali"), why: "Guesthouses and cafés along the village lanes." },
      { ref: inRef("goa", "panaji", "fontainhas"), why: "Coloured Portuguese-era lanes in the old capital." },
      { ref: inRef("karnataka", "mysuru", "mysore-palace"), why: "A palace and gardens in one compound, with the city around it." },
      { ref: inRef("uttarakhand", "rishikesh", "triveni-ghat"), why: "The ghats and ashrams along the river in the town centre." },
      { ref: inRef("sikkim", "gangtok", "mg-marg"), why: "A pedestrian promenade through the middle of the capital." },
      { ref: wRef("japan", "tokyo", "meiji-shrine"), why: "A forested shrine precinct beside Harajuku station." },
      { ref: wRef("singapore", "singapore", "merlion-park"), why: "The bayfront promenade around the Merlion." },
      { ref: wRef("nepal", "pokhara", "phewa-lake"), why: "A lakeside town with boats and the Annapurna range behind it." },
    ],
  },
  {
    slug: "budget",
    icon: "pin",
    picks: [
      { ref: inRef("rajasthan", "pushkar", "brahma-temple"), why: "A temple town walked end to end, with the bazaar in the middle." },
      { ref: inRef("rajasthan", "jaisalmer", "jaisalmer-fort"), why: "A living fort with guesthouses inside its walls." },
      { ref: inRef("himachal-pradesh", "kullu", "kasol"), why: "A riverside village of guesthouses and cafés in Parvati valley." },
      { ref: inRef("uttarakhand", "rishikesh", "ram-jhula"), why: "Bridges, ashrams and cafés on both banks of the Ganga." },
      { ref: inRef("kerala", "alappuzha", "alappuzha-beach"), why: "A beach town with the backwater jetty close by." },
      { ref: inRef("tamil-nadu", "mahabalipuram", "shore-temple"), why: "Rock-cut monuments in a small town on the coast." },
      { ref: inRef("karnataka", "hampi", "virupaksha-temple"), why: "Ruins and guesthouses on either side of the Tungabhadra." },
      { ref: inRef("west-bengal", "darjeeling", "darjeeling-railway"), why: "The hill town and its narrow-gauge line up from New Jalpaiguri." },
      { ref: wRef("nepal", "kathmandu", "kathmandu-durbar-square"), why: "The old palace square in the middle of the city." },
      { ref: wRef("thailand", "bangkok", "chatuchak"), why: "A weekend market of stalls beside the northern bus and rail lines." },
    ],
  },
];

export const travelCategoryBySlug = (slug: string): TravelCategory | undefined =>
  TRAVEL_CATEGORIES.find((category) => category.slug === slug);

export type ResolvedPick = {
  key: string;
  name: string;
  description: string;
  href: string;
  location: string;
  scope: "india" | "world";
  officialUrl?: string;
  why: string;
};

type Found = { area: Area; city: City; place: Place };

function findRef(ref: PlaceRef): Found | undefined {
  if (ref.scope === "india") {
    const found = indiaCityBySlug(ref.state, ref.city);
    const place = found?.city.places.find((entry) => entry.slug === ref.place);
    return found && place ? { area: found.state, city: found.city, place } : undefined;
  }
  const found = worldCityBySlug(ref.country, ref.city);
  const place = found?.city.places.find((entry) => entry.slug === ref.place);
  return found && place ? { area: found.country, city: found.city, place } : undefined;
}

/** Resolves one pick against `places.ts`; returns undefined if it does not exist. */
export function resolvePick(pick: CategoryPick): ResolvedPick | undefined {
  const found = findRef(pick.ref);
  if (!found) return undefined;
  const { area, city, place } = found;
  const scope = pick.ref.scope;
  const href =
    scope === "india"
      ? `/india/${area.slug}/${city.slug}#india-${city.slug}-${place.slug}`
      : `/world/${area.slug}#world-${city.slug}-${place.slug}`;
  return {
    key: `${area.slug}-${city.slug}-${place.slug}`,
    name: place.name,
    description: place.description,
    href,
    location: scope === "india" ? `India · ${area.name} · ${city.name}` : `${area.name} · ${city.name}`,
    scope,
    ...(place.officialUrl ? { officialUrl: place.officialUrl } : {}),
    why: pick.why,
  };
}

export function resolvedPicks(category: TravelCategory): ResolvedPick[] {
  return category.picks
    .map(resolvePick)
    .filter((pick): pick is ResolvedPick => pick !== undefined);
}
