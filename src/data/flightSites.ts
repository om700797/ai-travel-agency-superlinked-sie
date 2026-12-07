import { AIRLINES_DOMESTIC, AIRLINES_INTERNATIONAL } from "@/data/providers";
import {
  siteDomain,
  type DirectoryRegion,
  type DirectorySite,
} from "@/data/siteDirectory";
import { filterDirectoryRegions } from "@/data/siteDirectory";

/** [name, url, country?] — country is the airline's home market; platforms omit it. */
type Seed = [string, string, string?];

type SeedRegion = {
  id: string;
  label: string;
  seeds: Seed[];
};

const SEED_REGIONS: SeedRegion[] = [
  {
    id: "international-platforms",
    label: "International booking platforms",
    seeds: [
      ["Expedia", "https://expedia.com/"],
      ["Booking.com", "https://booking.com/"],
      ["Skyscanner", "https://skyscanner.net/"],
      ["KAYAK", "https://kayak.com/"],
      ["Momondo", "https://momondo.com/"],
      ["Priceline", "https://priceline.com/"],
      ["Orbitz", "https://orbitz.com/"],
      ["Travelocity", "https://travelocity.com/"],
      ["Trip.com", "https://trip.com/"],
      ["Kiwi.com", "https://kiwi.com/"],
      ["CheapOair", "https://cheapoair.com/"],
      ["Cheapflights", "https://cheapflights.com/"],
      ["eDreams", "https://edreams.com/"],
      ["Opodo", "https://opodo.com/"],
      ["lastminute.com", "https://lastminute.com/"],
      ["Hopper", "https://hopper.com/"],
      ["Alternative Airlines", "https://alternativeairlines.com/"],
      ["Airpaz", "https://airpaz.com/"],
      ["Wego", "https://wego.com/"],
      ["Jetcost", "https://jetcost.com/"],
      ["Liligo", "https://liligo.com/"],
      ["ITA Matrix", "https://matrix.itasoftware.com/"],
      ["Skiplagged", "https://skiplagged.com/"],
      ["CheapAir", "https://cheapair.com/"],
      ["OneTravel", "https://onetravel.com/"],
      ["Travelzoo", "https://travelzoo.com/"],
      ["FlightNetwork", "https://flightnetwork.com/"],
      ["Mytrip", "https://mytrip.com/"],
      ["Gotogate", "https://gotogate.com/"],
      ["FlightHub", "https://flighthub.com/"],
      ["BudgetAir", "https://budgetair.com/"],
      ["Bravofly", "https://bravofly.com/"],
      ["Webjet", "https://webjet.com/"],
      ["CheapTickets", "https://cheaptickets.com/"],
      ["Airwander", "https://airwander.com/"],
      ["Going", "https://going.com/"],
      ["Airfarewatchdog", "https://airfarewatchdog.com/"],
    ],
  },
  {
    id: "india-platforms",
    label: "India booking platforms",
    seeds: [
      ["MakeMyTrip", "https://makemytrip.com/"],
      ["Cleartrip", "https://cleartrip.com/"],
      ["EaseMyTrip", "https://easemytrip.com/"],
      ["ixigo", "https://ixigo.com/"],
      ["HappyEasyGo", "https://happyeasygo.com/"],
      ["Thomas Cook India", "https://thomascook.in/"],
      ["Akbar Travels", "https://akbartravels.com/"],
      ["Riya Travel", "https://riya.travel/"],
      ["Travomint", "https://travomint.com/"],
      ["EaseFly", "https://easefly.in/"],
    ],
  },
  {
    id: "india-airlines",
    label: "India airlines",
    seeds: [
      ["Air India Express", "https://airindiaexpress.com/", "India"],
      ["Akasa Air", "https://akasaair.com/", "India"],
      ["SpiceJet", "https://spicejet.com/", "India"],
      ["Alliance Air", "https://allianceair.in/", "India"],
      ["Star Air", "https://starair.in/", "India"],
      ["Fly91", "https://fly91.in/", "India"],
    ],
  },
  {
    id: "north-america",
    label: "North America airlines",
    seeds: [
      ["American Airlines", "https://aa.com/", "USA"],
      ["Delta Air Lines", "https://delta.com/", "USA"],
      ["Southwest Airlines", "https://southwest.com/", "USA"],
      ["Alaska Airlines", "https://alaskaair.com/", "USA"],
      ["JetBlue Airways", "https://jetblue.com/", "USA"],
      ["Frontier Airlines", "https://flyfrontier.com/", "USA"],
      ["Allegiant Air", "https://allegiantair.com/", "USA"],
      ["Hawaiian Airlines", "https://hawaiianairlines.com/", "USA"],
      ["Air Canada", "https://aircanada.com/", "Canada"],
      ["WestJet", "https://westjet.com/", "Canada"],
      ["Porter Airlines", "https://flyporter.com/", "Canada"],
      ["Air Transat", "https://airtransat.com/", "Canada"],
      ["Flair Airlines", "https://flyflair.com/", "Canada"],
    ],
  },
  {
    id: "europe",
    label: "Europe airlines",
    seeds: [
      ["British Airways", "https://britishairways.com/", "UK"],
      ["Virgin Atlantic", "https://virginatlantic.com/", "UK"],
      ["easyJet", "https://easyjet.com/", "UK"],
      ["Ryanair", "https://ryanair.com/", "Ireland"],
      ["Wizz Air", "https://wizzair.com/", "Hungary"],
      ["Lufthansa", "https://lufthansa.com/", "Germany"],
      ["Eurowings", "https://eurowings.com/", "Germany"],
      ["Air France", "https://airfrance.com/", "France"],
      ["KLM", "https://klm.com/", "Netherlands"],
      ["Transavia", "https://transavia.com/", "Netherlands"],
      ["Iberia", "https://iberia.com/", "Spain"],
      ["TAP Air Portugal", "https://flytap.com/", "Portugal"],
      ["Scandinavian Airlines (SAS)", "https://flysas.com/", "Sweden"],
      ["Norwegian Air Shuttle", "https://norwegian.com/", "Norway"],
      ["Finnair", "https://finnair.com/", "Finland"],
      ["LOT Polish Airlines", "https://lot.com/", "Poland"],
      ["Austrian Airlines", "https://austrian.com/", "Austria"],
      ["SWISS International Air Lines", "https://swiss.com/", "Switzerland"],
      ["Brussels Airlines", "https://brusselsairlines.com/", "Belgium"],
      ["Aer Lingus", "https://aerlingus.com/", "Ireland"],
      ["Icelandair", "https://icelandair.com/", "Iceland"],
      ["Aegean Airlines", "https://aegeanair.com/", "Greece"],
      ["ITA Airways", "https://ita-airways.com/", "Italy"],
      ["Air Europa", "https://aireuropa.com/", "Spain"],
      ["Turkish Airlines", "https://turkishairlines.com/", "Turkey"],
      ["Pegasus Airlines", "https://flypgs.com/", "Turkey"],
      ["airBaltic", "https://airbaltic.com/", "Latvia"],
      ["Croatia Airlines", "https://croatiaairlines.com/", "Croatia"],
      ["TAROM", "https://tarom.ro/", "Romania"],
      ["Smartwings", "https://smartwings.com/", "Czechia"],
      ["Condor", "https://condor.com/", "Germany"],
      ["TUIfly", "https://tuifly.com/", "Germany"],
      ["Edelweiss Air", "https://flyedelweiss.com/", "Switzerland"],
    ],
  },
  {
    id: "middle-east",
    label: "Middle East airlines",
    seeds: [
      ["Saudia", "https://saudia.com/", "Saudi Arabia"],
      ["flynas", "https://flynas.com/", "Saudi Arabia"],
      ["flyadeal", "https://flyadeal.com/", "Saudi Arabia"],
      ["Oman Air", "https://omanair.com/", "Oman"],
      ["SalamAir", "https://salamair.com/", "Oman"],
      ["Gulf Air", "https://gulfair.com/", "Bahrain"],
      ["Kuwait Airways", "https://kuwaitairways.com/", "Kuwait"],
      ["Jazeera Airways", "https://jazeeraairways.com/", "Kuwait"],
      ["Middle East Airlines", "https://mea.com.lb/", "Lebanon"],
      ["El Al", "https://elal.com/", "Israel"],
      ["Arkia", "https://arkia.co.il/", "Israel"],
      ["Israir", "https://israir.co.il/", "Israel"],
      ["Iraqi Airways", "https://iraqiairways.com.iq/", "Iraq"],
      ["Air Arabia", "https://airarabia.com/", "UAE"],
      ["Azerbaijan Airlines", "https://azal.az/", "Azerbaijan"],
    ],
  },
  {
    id: "asia-pacific",
    label: "Asia-Pacific airlines",
    seeds: [
      ["Singapore Airlines", "https://singaporeair.com/", "Singapore"],
      ["Scoot", "https://flyscoot.com/", "Singapore"],
      ["Malaysia Airlines", "https://malaysiaairlines.com/", "Malaysia"],
      ["AirAsia", "https://airasia.com/", "Malaysia"],
      ["Batik Air Malaysia", "https://batikair.com.my/", "Malaysia"],
      ["Thai Airways", "https://thaiairways.com/", "Thailand"],
      ["VietJet Air", "https://vietjetair.com/", "Vietnam"],
      ["Vietnam Airlines", "https://vietnamairlines.com/", "Vietnam"],
      ["Philippine Airlines", "https://philippineairlines.com/", "Philippines"],
      ["Garuda Indonesia", "https://garuda-indonesia.com/", "Indonesia"],
      ["Citilink", "https://citilink.co.id/", "Indonesia"],
      ["Japan Airlines", "https://jal.com/", "Japan"],
      ["All Nippon Airways (ANA)", "https://ana.co.jp/", "Japan"],
      ["Jetstar Japan", "https://jetstar.com/", "Japan"],
      ["Korean Air", "https://koreanair.com/", "South Korea"],
      ["Jeju Air", "https://jejuair.net/", "South Korea"],
      ["T'way Air", "https://trinityairways.com/", "South Korea"],
      ["China Southern Airlines", "https://csair.com/", "China"],
      ["China Eastern Airlines", "https://ceair.com/", "China"],
      ["Hainan Airlines", "https://hainanairlines.com/", "China"],
      ["Cathay Pacific", "https://cathaypacific.com/", "Hong Kong"],
      ["HK Express", "https://hkexpress.com/", "Hong Kong"],
      ["Greater Bay Airlines", "https://greaterbay-airlines.com/", "Hong Kong"],
      ["Spring Airlines", "https://ch.com/", "China"],
    ],
  },
  {
    id: "latin-america",
    label: "Latin America airlines",
    seeds: [
      ["Avianca", "https://avianca.com/", "Colombia"],
      ["Copa Airlines", "https://copaair.com/", "Panama"],
      ["Aeromexico", "https://aeromexico.com/", "Mexico"],
      ["Volaris", "https://volaris.com/", "Mexico"],
      ["Viva Aerobus", "https://vivaaerobus.com/", "Mexico"],
      ["GOL Linhas Aéreas", "https://voegol.com.br/", "Brazil"],
      ["Azul Brazilian Airlines", "https://voeazul.com.br/", "Brazil"],
      ["JetSMART", "https://jetsmart.com/", "Chile"],
      ["Sky Airline", "https://skyairline.com/", "Chile"],
      ["Aerolineas Argentinas", "https://aerolineas.com.ar/", "Argentina"],
      ["Caribbean Airlines", "https://caribbean-airlines.com/", "Trinidad and Tobago"],
      ["Wingo", "https://wingo.com/", "Colombia"],
      ["Surinam Airways", "https://flyslm.com/", "Suriname"],
      ["Boliviana de Aviación", "https://boa.bo/", "Bolivia"],
      ["Paranair", "https://paranair.com/", "Paraguay"],
      ["Arajet", "https://arajet.com/", "Dominican Republic"],
    ],
  },
  {
    id: "africa",
    label: "Africa airlines",
    seeds: [
      ["Kenya Airways", "https://kenya-airways.com/", "Kenya"],
      ["South African Airways", "https://flysaa.com/", "South Africa"],
      ["Airlink", "https://flyairlink.com/", "South Africa"],
      ["FlySafair", "https://flysafair.co.za/", "South Africa"],
      ["Fastjet", "https://fastjet.com/", "Tanzania"],
      ["EgyptAir", "https://egyptair.com/", "Egypt"],
      ["Royal Air Maroc", "https://royalairmaroc.com/", "Morocco"],
      ["Air Algerie", "https://airalgerie.dz/", "Algeria"],
      ["Tunisair", "https://tunisair.com/", "Tunisia"],
      ["RwandAir", "https://rwandair.com/", "Rwanda"],
      ["Air Mauritius", "https://airmauritius.com/", "Mauritius"],
      ["Uganda Airlines", "https://ugandairlines.com/", "Uganda"],
      ["Air Côte d'Ivoire", "https://aircotedivoire.com/", "Ivory Coast"],
      ["Precision Air", "https://precisionairtz.com/", "Tanzania"],
      ["Air Seychelles", "https://airseychelles.com/", "Seychelles"],
      ["Cabo Verde Airlines", "https://caboverdeairlines.com/", "Cabo Verde"],
    ],
  },
  {
    id: "oceania",
    label: "Oceania airlines",
    seeds: [
      ["Qantas", "https://qantas.com/", "Australia"],
      ["Virgin Australia", "https://virginaustralia.com/", "Australia"],
      ["Rex Airlines", "https://rex.com.au/", "Australia"],
      ["Air New Zealand", "https://airnewzealand.com/", "New Zealand"],
      ["Fiji Airways", "https://fijiairways.com/", "Fiji"],
      ["Air Tahiti Nui", "https://airtahitinui.com/", "French Polynesia"],
      ["Solomon Airlines", "https://flysolomons.com/", "Solomon Islands"],
      ["Aircalin", "https://aircalin.com/", "New Caledonia"],
      ["Air Vanuatu", "https://airvanuatu.com/", "Vanuatu"],
    ],
  },
  {
    id: "additional-asia",
    label: "Additional Asian airlines",
    seeds: [
      ["Biman Bangladesh Airlines", "https://biman-airlines.com/", "Bangladesh"],
      ["US-Bangla Airlines", "https://usbair.com/", "Bangladesh"],
      ["SriLankan Airlines", "https://srilankan.com/", "Sri Lanka"],
      ["Nepal Airlines", "https://nepalairlines.com.np/", "Nepal"],
      ["Himalaya Airlines", "https://himalaya-airlines.com/", "Nepal"],
      ["Pakistan International Airlines", "https://piac.com.pk/", "Pakistan"],
    ],
  },
];

/** Domains already listed on /flights as airline cards — the directory never repeats them. */
const pageDomains = new Set(
  [...AIRLINES_DOMESTIC, ...AIRLINES_INTERNATIONAL]
    .filter((airline) => airline.url)
    .map((airline) => siteDomain(airline.url!)),
);

export function buildFlightRegions(): DirectoryRegion[] {
  const seen = new Set(pageDomains);
  return SEED_REGIONS.map((region) => {
    const sites: DirectorySite[] = [];
    for (const [name, url, country] of region.seeds) {
      const domain = siteDomain(url);
      if (seen.has(domain)) continue;
      seen.add(domain);
      sites.push({ name, url, country });
    }
    return { id: region.id, label: region.label, sites };
  }).filter((region) => region.sites.length > 0);
}

export const FLIGHT_SITE_REGIONS: DirectoryRegion[] = buildFlightRegions();

export const FLIGHT_SITE_COUNT = FLIGHT_SITE_REGIONS.reduce(
  (total, region) => total + region.sites.length,
  0,
);

/** Regions with only the sites whose name, country or region matches the query. */
export function filterFlightSiteRegions(query: string): DirectoryRegion[] {
  return filterDirectoryRegions(FLIGHT_SITE_REGIONS, query);
}
