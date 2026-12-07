import type { Origin, OriginCity } from "@/lib/types";

export const ORIGINS: Origin[] = [
  { slug: "delhi", name: "Delhi NCR", state: "Delhi", lat: 28.6139, lng: 77.209, airportCode: "DEL", airportName: "Indira Gandhi International", railwayStation: "New Delhi (NDLS)", busStand: "Kashmere Gate ISBT" },
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777, airportCode: "BOM", airportName: "Chhatrapati Shivaji Maharaj", railwayStation: "Mumbai Central (MMCT)", busStand: "Dadar" },
  { slug: "kanpur", name: "Kanpur", state: "Uttar Pradesh", lat: 26.4499, lng: 80.3319, airportCode: "KNU", airportName: "Kanpur Airport", railwayStation: "Kanpur Central (CNB)", busStand: "Jhakarkati" },
  { slug: "lucknow", name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462, airportCode: "LKO", airportName: "Chaudhary Charan Singh", railwayStation: "Lucknow Charbagh (LKO)", busStand: "Alambagh" },
  { slug: "bengaluru", name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, airportCode: "BLR", airportName: "Kempegowda International", railwayStation: "KSR Bengaluru (SBC)", busStand: "Majestic" },
  { slug: "hyderabad", name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867, airportCode: "HYD", airportName: "Rajiv Gandhi International", railwayStation: "Secunderabad (SC)", busStand: "MGBS" },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, airportCode: "MAA", airportName: "Chennai International", railwayStation: "Chennai Central (MAS)", busStand: "Koyambedu" },
  { slug: "kolkata", name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639, airportCode: "CCU", airportName: "Netaji Subhas Chandra Bose", railwayStation: "Howrah (HWH)", busStand: "Esplanade" },
  { slug: "ahmedabad", name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714, airportCode: "AMD", airportName: "Sardar Vallabhbhai Patel", railwayStation: "Ahmedabad (ADI)", busStand: "Geeta Mandir" },
  { slug: "jaipur", name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873, airportCode: "JAI", airportName: "Jaipur International", railwayStation: "Jaipur Junction (JP)", busStand: "Sindhi Camp" },
  { slug: "pune", name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, airportCode: "PNQ", airportName: "Pune Airport", railwayStation: "Pune Junction (PUNE)", busStand: "Swargate" },
];

export const originBySlug = (slug: string): Origin | undefined => ORIGINS.find((o) => o.slug === slug);

export const ORIGIN_OPTIONS = ORIGINS.map((o) => ({ value: o.slug as OriginCity, label: `${o.name}, ${o.state}` }));
