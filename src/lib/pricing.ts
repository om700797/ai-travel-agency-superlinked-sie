import { randomUUID } from "node:crypto";
import { destinationBySlug } from "@/data/destinations";
import { originBySlug } from "@/data/origins";
import {
  AIRLINES_DOMESTIC,
  AIRLINES_INTERNATIONAL,
  BUS_PLATFORMS_INDIA,
  BUS_PLATFORMS_INTERNATIONAL,
  BUS_STATE_TRANSPORT,
  PROVIDER_URLS,
  type Provider,
} from "@/data/providers";
import type {
  Destination,
  Origin,
  OriginCity,
  PlanLink,
  PlanRequest,
  QuoteLeg,
  QuoteLegOffer,
  TravelPlan,
} from "@/lib/types";
import { PLAN_SCHEMA_VERSION } from "@/lib/types";
import { withoutMeasurements } from "@/lib/format";

/**
 * The journey planner is planning-only. It never states a fare, a room rate, a
 * rating, a travel time, a saving or an availability: every number of that kind
 * lives on the provider's own site, and the only thing this module hands out is
 * the traveller's inputs, written advice and a link to that site.
 */

export const IRCTC_URL = "https://www.irctc.co.in/";

const STAY_PLATFORMS_INDIA: Provider[] = [
  { name: "MakeMyTrip", url: "https://makemytrip.com/" },
  { name: "Cleartrip", url: "https://cleartrip.com/" },
  { name: "Booking.com", url: "https://booking.com/" },
  { name: "Agoda", url: "https://agoda.com/" },
  { name: "Airbnb India", url: "https://airbnb.co.in/" },
];

const STAY_PLATFORMS_WORLD: Provider[] = [
  { name: "Booking.com", url: "https://booking.com/" },
  { name: "Agoda", url: "https://agoda.com/" },
  { name: "Expedia", url: "https://expedia.com/" },
  { name: "Trip.com", url: "https://trip.com/" },
  { name: "Airbnb", url: "https://airbnb.com/" },
];

const link = (label: string, url: string, note?: string): PlanLink => ({ label, url, note });

const providerLink = (provider: Provider): PlanLink =>
  link(provider.name, provider.url ?? "", provider.note);

const OFFER_MODES = {
  cab: "cab",
  bike: "bike",
  bus: "bus",
  train: "train",
  flight: "flight",
  stay: "stay",
  food: "food",
  sight: "sight",
} as const;

function offer(
  legKey: string,
  index: number,
  mode: QuoteLegOffer["mode"],
  title: string,
  operator: string,
  detail: string,
  links: PlanLink[],
): QuoteLegOffer {
  return {
    id: `${legKey}-${index}`,
    mode: OFFER_MODES[mode],
    title,
    operator,
    detail,
    links: links.filter((l) => l.url !== ""),
  };
}

function originFor(slug: OriginCity): Origin {
  const origin = originBySlug(slug);
  if (!origin) throw new Error("Unknown origin city");
  return origin;
}

function destinationFor(slug: string): Destination {
  const dest = destinationBySlug(slug);
  if (!dest) throw new Error("Unknown destination");
  return dest;
}

function stateBusProvider(dest: Destination): Provider | null {
  const state = dest.state.toLowerCase();
  const match = BUS_STATE_TRANSPORT.find((p) => p.note?.toLowerCase().includes(state) || p.name.toLowerCase().includes(state));
  return match ?? null;
}

function airlinesFor(dest: Destination): Provider[] {
  if (dest.region === "India") return AIRLINES_DOMESTIC;
  return [...AIRLINES_DOMESTIC, ...AIRLINES_INTERNATIONAL];
}

const WANTS_FLIGHT = new Set(["any", "flight"]);
const WANTS_TRAIN = new Set(["any", "train"]);
const WANTS_BUS = new Set(["any", "bus"]);
const WANTS_CAR = new Set(["any", "car"]);

/** Countries reachable from India by road; a coach offer is invented anywhere else. */
const COACH_COUNTRIES = new Set(["Nepal", "Bhutan"]);

export function parsePlanRequest(body: unknown): PlanRequest {
  const raw = (body ?? {}) as Partial<PlanRequest>;
  const origin = originFor(raw.origin as OriginCity);
  const destination = destinationFor(String(raw.destination ?? ""));

  const nights = Number(raw.nights ?? 2);
  const travellers = Number(raw.travellers ?? 2);
  const rooms = Number(raw.rooms ?? 1);
  const date = typeof raw.date === "string" && raw.date ? raw.date : new Date().toISOString().slice(0, 10);

  return {
    origin: origin.slug,
    destination: destination.slug,
    date,
    nights: Math.min(21, Math.max(1, Math.round(nights) || 1)),
    travellers: Math.min(20, Math.max(1, Math.round(travellers) || 1)),
    rooms: Math.min(10, Math.max(1, Math.round(rooms) || 1)),
    roundTrip: raw.roundTrip !== false,
    mode: (["any", "flight", "train", "bus", "car"] as const).includes(raw.mode as PlanRequest["mode"])
      ? (raw.mode as PlanRequest["mode"])
      : "any",
    travellerType: typeof raw.travellerType === "string" ? raw.travellerType : "family",
  };
}

const TRIP_ADVICE: Record<string, string[]> = {
  family: [
    "Write every traveller's name exactly as it appears on their photo ID before you open a booking page.",
    "Ask each provider for a child fare rule; age bands differ between airlines, trains and hotels.",
  ],
  senior: [
    "Tell each provider about mobility needs when you book, not at the counter.",
    "Check whether the site offers a lower-floor room or a step-free route before you pay.",
  ],
  honeymoon: [
    "Ask the property directly about the room and any special request; the booking site rarely carries that detail.",
    "Keep one copy of every confirmation on your phone and one offline.",
  ],
  budget: [
    "Compare on the provider's own site: a platform and the operator can price the same seat differently.",
    "Night trains and overnight buses trade a hotel night for travel time; you choose the trade-off.",
  ],
  pilgrimage: [
    "Temple and shrine timings change with the season and the festival calendar; check the official site.",
    "Some shrines require registration or a pass before you travel; carry the confirmation.",
  ],
  student: [
    "Ask at the counter for student concessions; they are usually not sold online.",
    "Keep a scanned copy of your ID in your phone and in your email.",
  ],
};

export function buildPlan(input: PlanRequest): TravelPlan {
  const origin = originFor(input.origin);
  const dest = destinationFor(input.destination);
  const isIndia = dest.region === "India";
  const legs: QuoteLeg[] = [];
  let step = 0;

  const next = (leg: Omit<QuoteLeg, "step">): QuoteLeg => {
    step += 1;
    return { step, ...leg };
  };

  // 1. First mile ------------------------------------------------------------
  legs.push(
    next({
      key: "first-mile",
      title: `Home to ${origin.name}'s ${origin.railwayStation ? "station or airport" : "airport"}`,
      from: "Your address",
      to: origin.airportName,
      description:
        "The first mile is the one most trips get wrong: leave a wide margin for city traffic and for the walk from the drop-off to the gate.",
      advice: [
        "Ask your driver to drop you at the departures ramp, not at the car park.",
        "Metro or city bus works well for a solo traveller with one bag; a cab keeps a family together.",
      ],
      offers: [
        offer(
          "first-mile",
          1,
          "cab",
          "Search a ride to the terminal",
          "Official sites",
          "Enter your pickup address and the terminal on the provider's own site or app; the pickup point and the fare are theirs to show.",
          [link("Ola", PROVIDER_URLS.ola), link("Uber", PROVIDER_URLS.uber)],
        ),
        offer(
          "first-mile",
          2,
          "cab",
          "Search a booked car to the terminal",
          "Official sites",
          "Enter your pickup address and the terminal on the operator's own site; the vehicle, the driver and the fare are theirs to show.",
          [link("Savaari", PROVIDER_URLS.savaari)],
        ),
      ],
    }),
  );

  // 2. Long haul ------------------------------------------------------------
  const longHaulOffers: QuoteLegOffer[] = [];

  if (WANTS_FLIGHT.has(input.mode)) {
    const airlines = airlinesFor(dest);
    longHaulOffers.push(
      offer(
        "long-haul",
        1,
        "flight",
        `Search ${origin.airportCode} → ${dest.airportCode} on the airline's own site`,
        "Airline official sites",
        "Pick an airline, enter your date and passenger count there; timings and fares are theirs to show.",
        airlines.map(providerLink),
      ),
    );
  }

  if (isIndia && dest.stationName && WANTS_TRAIN.has(input.mode)) {
    longHaulOffers.push(
      offer(
        "long-haul",
        2,
        "train",
        `Train to ${dest.stationName}`,
        "Indian Railways",
        "Look up the train on IRCTC by station name and date; the seat map there is the only real one.",
        [link("IRCTC", IRCTC_URL)],
      ),
    );
  }

  if (WANTS_BUS.has(input.mode) && (isIndia || COACH_COUNTRIES.has(dest.country))) {
    const rtc = isIndia ? stateBusProvider(dest) : null;
    longHaulOffers.push(
      offer(
        "long-haul",
        3,
        "bus",
        isIndia ? `Bus towards ${dest.name}` : `Coach towards ${dest.name}`,
        rtc ? rtc.name : "Official sites",
        isIndia
          ? "Search the route, the date and the boarding point on the operator's own site; the timetable and the seat map there are theirs."
          : "Search the route and the date on the operator's own site; the timetable and the seat map there are theirs.",
        rtc
          ? [providerLink(rtc), ...BUS_PLATFORMS_INDIA.slice(0, 3).map(providerLink)]
          : (isIndia ? BUS_PLATFORMS_INDIA.slice(0, 4) : BUS_PLATFORMS_INTERNATIONAL).map(providerLink),
      ),
    );
  }

  if (WANTS_CAR.has(input.mode) && (isIndia || COACH_COUNTRIES.has(dest.country))) {
    longHaulOffers.push(
      offer(
        "long-haul",
        4,
        "cab",
        "Search a car for the whole route",
        "Official sites",
        "Enter the pickup, the destination and your dates on the operator's own site; the vehicle, the driver and the fare are theirs to show.",
        [
          link("Savaari", PROVIDER_URLS.savaari),
          link("Zoomcar", PROVIDER_URLS.zoomcar),
          link("Revv", PROVIDER_URLS.revv),
        ],
      ),
    );
  }

  legs.push(
    next({
      key: "long-haul",
      title: `${origin.name} → ${dest.name}`,
      from: origin.airportName,
      to: dest.airportName,
      description: `The main run: ${origin.name} to ${dest.name}. ${dest.tagline}.`,
      advice: [
        "Book on the provider's own site so the ticket, the cancellation rule and the support line are theirs.",
        "Nothing on this page holds a seat: a booking exists only once the provider has issued it.",
      ],
      offers: longHaulOffers,
    }),
  );

  // 3. Arrival transfer -----------------------------------------------------
  legs.push(
    next({
      key: "arrival",
      title: `Arrival transfer in ${dest.name}`,
      from: (isIndia && dest.stationName) || dest.airportName,
      to: dest.name,
      description: isIndia
        ? "Plan how you get from the terminal or the bus stand to your stay before you arrive; compare the options on their own sites rather than at the kerb."
        : "Airport trains, official taxis and ride-hailing all run from the terminal; compare the three on their own sites before you commit at the kerb.",
      advice: isIndia
        ? [
            "Compare the airport's own transport page with a ride-hailing app before you choose.",
            "Ride-hailing pickup points at Indian airports and stations are often a marked zone, not the kerb.",
          ]
        : [
            "Check whether the terminal has its own rail link, and compare it with a taxi at peak hours.",
            "Use the official taxi rank, not a person offering a car inside the terminal.",
            "Check the fare rule on the rank's own sign or meter before you leave.",
          ],
      offers: isIndia
        ? [
            offer(
              "arrival",
              1,
              "cab",
              `Search a ride into ${dest.name}`,
              "Official sites",
              "Set the terminal as the pickup point on the provider's own site and confirm the car number against it.",
              [link("Ola", PROVIDER_URLS.ola), link("Uber", PROVIDER_URLS.uber)],
            ),
            offer(
              "arrival",
              2,
              "cab",
              "Search a booked transfer",
              "Official sites",
              "Enter the terminal and your stay on the operator's own site; the vehicle, the driver and the fare are theirs to show.",
              [link("Savaari", PROVIDER_URLS.savaari)],
            ),
          ]
        : [
            offer(
              "arrival",
              1,
              "cab",
              `Search a ride into ${dest.name}`,
              "Official sites",
              "Set the terminal as the pickup point on the provider's own site and confirm the car number against it.",
              [link("Uber", PROVIDER_URLS.uber)],
            ),
            offer(
              "arrival",
              2,
              "cab",
              "Check the airport's own taxi page",
              "Official sites",
              "Read the arrival page of the airport you land at for the taxi rank and its fare rule.",
              [],
            ),
          ],
    }),
  );

  // 4. Stay -----------------------------------------------------------------
  const stayPlatforms = isIndia ? STAY_PLATFORMS_INDIA : STAY_PLATFORMS_WORLD;
  legs.push(
    next({
      key: "stay",
      title: `Stay in ${dest.name}`,
      from: dest.name,
      to: dest.name,
      description: `${input.nights} night${input.nights > 1 ? "s" : ""}, ${
        input.rooms
      } room${input.rooms > 1 ? "s" : ""} for ${input.travellers} traveller${
        input.travellers > 1 ? "s" : ""
      }. We list no hotel, no star rating and no room rate; the official sites below show what is available on your dates.`,
      advice: [
        "Search the same dates on two of the official sites; the same property can be listed differently.",
        "Read the cancellation rule before you pay, and keep the property's own contact details.",
        "For a special request, use the contact details published on the property's own site.",
      ],
      offers: [
        offer(
          "stay",
          1,
          "stay",
          "Find a room for your dates",
          "Official sites",
          "Enter the dates and the number of rooms; availability and rates are the site's.",
          stayPlatforms.map(providerLink),
        ),
      ],
    }),
  );

  // 5. In the destination ---------------------------------------------------
  legs.push(
    next({
      key: "sightseeing",
      title: `What to do in ${dest.name}`,
      from: dest.name,
      to: dest.name,
      description: withoutMeasurements(dest.summary),
      advice: [dest.bestTime, ...dest.highlights.slice(0, 3).map((h) => `Worth the time: ${h}.`)],
      offers: dest.itinerary.slice(0, 2).map((day, i) =>
        offer("sightseeing", i + 1, "sight", day.title, dest.name, withoutMeasurements(day.detail), []),
      ),
    }),
  );

  // 6. Food -----------------------------------------------------------------
  legs.push(
    next({
      key: "food",
      title: "Food and water",
      from: dest.name,
      to: dest.name,
      description:
        "Eat where the locals queue, drink sealed water, and keep a plain back-up meal in your bag for travel days.",
      advice: isIndia
        ? [
            "Vegetarian, Jain and halal kitchens are common in Indian towns; ask before you sit down.",
            "Carry a refillable bottle and a small packet of biscuits for a delayed leg.",
          ]
        : [
            "Check the tap-water advice for the country on its official travel site before you rely on it.",
            "Ask about the main local dietary rules before you order; a phrase card helps.",
          ],
      offers: [],
    }),
  );

  // 7. Return ---------------------------------------------------------------
  if (input.roundTrip) {
    const returnOffers: QuoteLegOffer[] = [];

    if (WANTS_FLIGHT.has(input.mode)) {
      returnOffers.push(
        offer(
          "return",
          1,
          "flight",
          `Search ${dest.airportCode} → ${origin.airportCode} on the airline's own site`,
          "Airline official sites",
          "Open the same airline page and search the reverse route.",
          airlinesFor(dest).map(providerLink),
        ),
      );
    }

    if (isIndia && dest.stationName && WANTS_TRAIN.has(input.mode)) {
      returnOffers.push(
        offer(
          "return",
          2,
          "train",
          "Return train",
          "Indian Railways",
          "The return train is a separate booking on IRCTC.",
          [link("IRCTC", IRCTC_URL)],
        ),
      );
    }

    if (WANTS_BUS.has(input.mode) && (isIndia || COACH_COUNTRIES.has(dest.country))) {
      const rtc = isIndia ? stateBusProvider(dest) : null;
      returnOffers.push(
        offer(
          "return",
          3,
          "bus",
          "Return coach",
          rtc ? rtc.name : "Official sites",
          "Search the reverse direction on the operator's own site.",
          rtc
            ? [providerLink(rtc), ...BUS_PLATFORMS_INDIA.slice(0, 2).map(providerLink)]
            : (isIndia ? BUS_PLATFORMS_INDIA.slice(0, 3) : BUS_PLATFORMS_INTERNATIONAL).map(providerLink),
        ),
      );
    }

    if (WANTS_CAR.has(input.mode) && (isIndia || COACH_COUNTRIES.has(dest.country))) {
      returnOffers.push(
        offer(
          "return",
          4,
          "cab",
          "Search a return car",
          "Official sites",
          "Enter the reverse route and your dates on the operator's own site; the vehicle, the driver and the fare are theirs to show.",
          [
            link("Savaari", PROVIDER_URLS.savaari),
            link("Zoomcar", PROVIDER_URLS.zoomcar),
            link("Revv", PROVIDER_URLS.revv),
          ],
        ),
      );
    }

    legs.push(
      next({
        key: "return",
        title: `Back home to ${origin.name}`,
        from: dest.name,
        to: origin.name,
        description: `The same route in reverse. Book the return on the same provider site, as its own booking.`,
        advice: [
          "Leave a buffer between your arrival and the next thing you have to do at home.",
          "Check the return terminal before you leave: some airlines use a different one.",
        ],
        offers: returnOffers,
      }),
    );
  }

  const checklist = [
    `Photo ID for every traveller, in the name used on the booking.`,
    dest.visa ?? "Check current permit and ID requirements on official sources before you travel.",
    `Seasons when ${dest.name} is typically visited: ${dest.bestTime}. Confirm current local guidance.`,
    ...(TRIP_ADVICE[input.travellerType] ?? TRIP_ADVICE.family),
    "Book, pay and cancel only on the provider's own site — nothing on this page holds a seat, a room or a ticket.",
  ];

  return {
    id: `plan_${randomUUID().slice(0, 8)}`,
    schemaVersion: PLAN_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    request: input,
    originName: origin.name,
    destinationName: dest.name,
    destinationSlug: dest.slug,
    date: input.date,
    legs,
    checklist,
    notes: [
      "This planner is planning only: it books nothing, holds nothing and takes no payment.",
      "Fares, room rates, ratings, travel times and availability change daily and are shown only on the provider's own site.",
      "Every link points to a provider's or operator's official site; we show no price of our own and add no markup.",
    ],
  };
}
