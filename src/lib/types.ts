export type Region = "India" | "World";

export type ServiceKey = "flight" | "bus" | "cab" | "hotel" | "activities";

export interface Service {
  key: ServiceKey;
  name: string;
  blurb: string;
}

export interface Category {
  slug: string;
  name: string;
  blurb: string;
  image?: string;
  imageCredit?: string;
}

export interface Addon {
  key: string;
  service: ServiceKey;
  name: string;
  price: number;
  unit: "person" | "booking";
}

export interface ItineraryDay {
  title: string;
  detail: string;
}

export interface TravelPackage {
  slug: string;
  title: string;
  region: Region;
  categories: string[];
  destination: string;
  startCity: string;
  nights: number;
  days: number;
  price: number;
  oldPrice?: number;
  image?: string;
  imageAlt?: string;
  rating: number;
  reviews: number;
  seatsLeft: number;
  nextDeparture: string;
  summary: string;
  highlights: string[];
  included: string[];
  addons: Addon[];
  itinerary: ItineraryDay[];
}

export type LegModeKey = "flight" | "train" | "bus" | "cab" | "hotel";

export interface LegOffer {
  id: string;
  mode: LegModeKey;
  operator: string;
  price: number;
  duration: string;
  timing: string;
  fees: string;
  note: string;
  best?: boolean;
}

export interface FoodStop {
  key: string;
  name: string;
  detail: string;
  price: number;
  unit: string;
}

export interface DhamStop {
  name: string;
  altitude: string;
  note: string;
}

export type DocumentType = "aadhaar" | "pan" | "passport" | "visa" | "bank" | "selfie";

export interface StoredDocument {
  id: string;
  type: DocumentType;
  holder: string;
  last4: string;
  expiry: string | null;
  fileName: string;
  size: number;
  createdAt: string;
  status: "in-review" | "verified";
}

export type OriginCity =
  | "delhi"
  | "mumbai"
  | "kanpur"
  | "lucknow"
  | "bengaluru"
  | "hyderabad"
  | "chennai"
  | "kolkata"
  | "ahmedabad"
  | "jaipur"
  | "pune";

export interface Origin {
  slug: OriginCity;
  name: string;
  state: string;
  lat: number;
  lng: number;
  airportCode: string;
  airportName: string;
  railwayStation: string;
  busStand: string;
}

export interface HotelOption {
  name: string;
  stars: 3 | 4 | 5;
  area: string;
  pricePerNight: number;
  amenities: string[];
  distanceKm: number;
}

export interface MealOption {
  label: string;
  price: number;
  note: string;
}

export interface Destination {
  slug: string;
  name: string;
  region: Region;
  state: string;
  country: string;
  tagline: string;
  summary: string;
  image: string;
  /** Optional landscape hero used from the tablet breakpoint up. */
  imageWide?: string;
  imageCredit: string;
  imageFocus?: string;
  lat: number;
  lng: number;
  airportCode: string;
  airportName: string;
  stationName: string | null;
  airportToTownKm: number;
  days: number;
  bestTime: string;
  altitude?: string;
  currency?: string;
  visa?: string;
  language?: string;
  highlights: string[];
  itinerary: { title: string; detail: string }[];
  hotels: HotelOption[];
  meals: MealOption[];
  tags: string[];
}

/** A link out to a provider's own site — the only place anything is booked. */
export interface PlanLink {
  label: string;
  url: string;
  note?: string;
}

export interface QuoteLegOffer {
  id: string;
  mode: "cab" | "bike" | "bus" | "train" | "flight" | "stay" | "food" | "sight";
  title: string;
  operator: string;
  detail: string;
  links: PlanLink[];
}

export interface QuoteLeg {
  step: number;
  key: string;
  title: string;
  from: string;
  to: string;
  description: string;
  advice: string[];
  offers: QuoteLegOffer[];
}

export interface PlanRequest {
  origin: OriginCity;
  destination: string;
  date: string;
  nights: number;
  travellers: number;
  rooms: number;
  roundTrip: boolean;
  mode: "any" | "flight" | "train" | "bus" | "car";
  travellerType: string;
}

/**
 * What the planner returns: the traveller's own inputs, planning advice and
 * links to official provider sites. No fare, room rate, rating, timing or
 * availability is stored or shown — those live on the provider's page.
 * v3 also refuses every earlier record: plans written before it carried
 * named-supplier claims (cab products, airline lists, transfer rates).
 * v4 refuses the v3 records themselves: that generator still baked a
 * "Best time for …" line, a "No permit needed for Indian nationals" claim and
 * the destination's altitude into the plan text, so those records must not
 * render either.
 */
export const PLAN_SCHEMA_VERSION = 4;

export interface TravelPlan {
  id: string;
  /** Bumped whenever the planning-only contract changes; older plans are not rendered. */
  schemaVersion: number;
  createdAt: string;
  request: PlanRequest;
  originName: string;
  destinationName: string;
  destinationSlug: string;
  date: string;
  legs: QuoteLeg[];
  checklist: string[];
  notes: string[];
}

export interface Booking {
  reference: string;
  packageSlug: string;
  packageTitle: string;
  name: string;
  email: string;
  phone: string;
  travellers: number;
  departure: string;
  city: string;
  addons: string[];
  notes: string;
  total: number;
  createdAt: string;
  status: "requested";
}
