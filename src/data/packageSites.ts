import { filterDirectoryRegions, type DirectoryRegion, type DirectorySite } from "@/data/siteDirectory";

/** [name, url, country?] — country is the home market where the operator is national. */
type Seed = [string, string, string?];

type SeedRegion = {
  id: string;
  label: string;
  seeds: Seed[];
};

const SEED_REGIONS: SeedRegion[] = [
  {
    id: "international-platforms",
    label: "International platforms",
    seeds: [
      ["TourRadar", "https://tourradar.com/"],
      ["G Adventures", "https://gadventures.com/"],
      ["Intrepid Travel", "https://intrepidtravel.com/"],
      ["Trafalgar", "https://trafalgar.com/"],
      ["Contiki", "https://contiki.com/"],
      ["Globus Journeys", "https://globusjourneys.com/"],
      ["Cosmos", "https://cosmos.com/"],
      ["Insight Vacations", "https://insightvacations.com/"],
      ["Collette", "https://gocollette.com/"],
      ["Tauck", "https://tauck.com/"],
      ["Abercrombie & Kent", "https://abercrombiekent.com/"],
      ["Exodus Adventure Travels", "https://exodustravels.com/"],
      ["Explore Worldwide", "https://explore.co.uk/"],
      ["On The Go Tours", "https://onthegotours.com/"],
      ["Europamundo", "https://europamundo.com/"],
      ["Exoticca", "https://exoticca.com/"],
      ["Tourlane", "https://tourlane.com/"],
      ["Evaneos", "https://evaneos.com/"],
      ["Responsible Travel", "https://responsibletravel.com/"],
      ["Much Better Adventures", "https://muchbetteradventures.com/"],
      ["World Expeditions", "https://worldexpeditions.com/"],
      ["National Geographic Expeditions", "https://nationalgeographic.com/"],
      ["EF Go Ahead Tours", "https://goaheadtours.com/"],
      ["Overseas Adventure Travel", "https://oattravel.com/"],
      ["Gate 1 Travel", "https://gate1travel.com/"],
      ["Kensington Tours", "https://kensingtontours.com/"],
      ["Goway Travel", "https://goway.com/"],
      ["Bamba Travel", "https://bambatravel.com/"],
      ["INTRO Travel", "https://introtravel.com/"],
      ["Travelstride", "https://travelstride.com/"],
    ],
  },
  {
    id: "india",
    label: "India",
    seeds: [
      ["MakeMyTrip Holidays", "https://makemytrip.com/", "India"],
      ["Thomas Cook India", "https://thomascook.in/", "India"],
      ["SOTC Travel", "https://sotc.in/", "India"],
      ["Kesari Tours", "https://kesari.in/", "India"],
      ["Veena World", "https://veenaworld.com/", "India"],
      ["EaseMyTrip Holidays", "https://easemytrip.com/", "India"],
      ["Akbar Holidays", "https://akbartravels.com/", "India"],
      ["Flamingo Transworld", "https://flamingotravels.co.in/", "India"],
      ["GT Holidays", "https://gtholidays.in/", "India"],
      ["Pickyourtrail", "https://pickyourtrail.com/", "India"],
      ["Thrillophilia", "https://thrillophilia.com/", "India"],
      ["TravelTriangle", "https://traveltriangle.com/", "India"],
      ["WanderOn", "https://wanderon.in/", "India"],
      ["JustWravel", "https://justwravel.com/", "India"],
      ["Trawell.in", "https://trawell.in/", "India"],
      ["Iris Holidays", "https://irisholidays.com/", "India"],
      ["Tamarind Global", "https://tamarindglobal.com/", "India"],
      ["BigBreaks", "https://bigbreaks.com/", "India"],
      ["La Vacanza Travel", "https://lavacanza.in/", "India"],
      ["Travel Tours", "https://traveltours.in/", "India"],
      ["Sunday Pure Holidays", "https://sundaypureholidays.com/", "India"],
      ["InAir Holidays", "https://inairholidays.com/", "India"],
      ["Journey Cart Holidays", "https://journeycartholidays.com/", "India"],
      ["Windmill Holidays", "https://windmillholidays.in/", "India"],
      ["Trailblazers India", "https://trailblazersindia.com/", "India"],
      ["Aaryan Leisure & Holidays", "https://aaryanholidays.com/", "India"],
    ],
  },
  {
    id: "usa-canada",
    label: "USA & Canada",
    seeds: [
      ["Road Scholar", "https://roadscholar.org/", "USA"],
      ["Adventures by Disney", "https://adventuresbydisney.com/", "USA"],
      ["Brendan Vacations", "https://brendanvacations.com/", "USA"],
      ["CIE Tours", "https://cietours.com/"],
      ["Transat", "https://transat.com/", "Canada"],
      ["Air Canada Vacations", "https://vacations.aircanada.com/", "Canada"],
      ["WestJet Vacations", "https://westjet.com/", "Canada"],
      ["Butterfield & Robinson", "https://butterfield.com/", "Canada"],
      ["Backroads", "https://backroads.com/", "USA"],
      ["Classic Journeys", "https://classicjourneys.com/", "USA"],
      ["Country Walkers", "https://countrywalkers.com/", "USA"],
      ["Alexander + Roberts", "https://alexanderroberts.com/", "USA"],
      ["Micato Safaris", "https://micato.com/"],
      ["Central Holidays", "https://centralholidays.com/", "USA"],
      ["American Discount Vacations", "https://americandiscountvacations.com/", "USA"],
    ],
  },
  {
    id: "uk-europe",
    label: "UK & Europe",
    seeds: [
      ["TUI", "https://tui.co.uk/", "UK"],
      ["easyJet holidays", "https://easyjet.com/", "UK"],
      ["On the Beach", "https://onthebeach.co.uk/", "UK"],
      ["loveholidays", "https://loveholidays.com/", "UK"],
      ["Hays Travel", "https://haystravel.co.uk/", "UK"],
      ["Trailfinders", "https://trailfinders.com/", "UK"],
      ["Kuoni", "https://kuoni.co.uk/", "UK"],
      ["Audley Travel", "https://audleytravel.com/", "UK"],
      ["Riviera Travel", "https://rivieratravel.co.uk/", "UK"],
      ["Titan Travel", "https://titantravel.co.uk/", "UK"],
      ["Newmarket Holidays", "https://newmarketholidays.co.uk/", "UK"],
      ["Saga Holidays", "https://saga.co.uk/", "UK"],
      ["HF Holidays", "https://hfholidays.co.uk/", "UK"],
      ["Inntravel", "https://inntravel.co.uk/", "UK"],
      ["Macs Adventure", "https://macsadventure.com/", "UK"],
      ["Headwater", "https://headwater.com/", "UK"],
      ["Inghams", "https://inghams.co.uk/", "UK"],
      ["Neilson", "https://neilson.co.uk/", "UK"],
      ["Olympic Holidays", "https://olympicholidays.com/", "UK"],
      ["Sunvil", "https://sunvil.co.uk/", "UK"],
      ["Jules Verne", "https://vjv.com/", "UK"],
      ["Ramble Worldwide", "https://rambleworldwide.co.uk/", "UK"],
      ["DERTOUR", "https://dertour.de/", "Germany"],
      ["Alltours", "https://alltours.de/", "Germany"],
      ["Schauinsland-Reisen", "https://schauinsland-reisen.de/", "Germany"],
      ["Coral Travel", "https://coraltravel.de/", "Germany"],
      ["ÖGER TOURS", "https://oeger.de/", "Germany"],
      ["Kuoni Switzerland", "https://kuoni.ch/", "Switzerland"],
      ["Hotelplan", "https://hotelplan.ch/", "Switzerland"],
      ["lastminute.com", "https://lastminute.com/", "UK"],
      ["Viajes El Corte Inglés", "https://viajeselcorteingles.es/", "Spain"],
      ["W2M", "https://w2m.com/", "Spain"],
      ["Club Med", "https://clubmed.com/", "France"],
      ["Voyage Privé", "https://voyage-prive.com/", "France"],
      ["Secret Escapes", "https://secretescapes.com/", "UK"],
      ["Center Parcs", "https://centerparcs.com/", "UK"],
    ],
  },
  {
    id: "middle-east",
    label: "Middle East",
    seeds: [
      ["Emirates Holidays", "https://emiratesholidays.com/", "UAE"],
      ["dnata Travel", "https://dnatatravel.com/", "UAE"],
      ["Almosafer", "https://almosafer.com/", "Saudi Arabia"],
      ["Holiday Factory", "https://holiday-factory.com/", "UAE"],
      ["Nirvana Travel & Tourism", "https://nirvanatravel.ae/", "UAE"],
      ["Arabian Adventures", "https://arabian-adventures.com/", "UAE"],
      ["Rayna Tours", "https://raynatours.com/", "UAE"],
      ["Jazeera Airways Holidays", "https://jazeeraairways.com/", "Kuwait"],
    ],
  },
  {
    id: "east-southeast-asia",
    label: "East & Southeast Asia",
    seeds: [
      ["JTB", "https://jtb.co.jp/", "Japan"],
      ["H.I.S. Travel", "https://his-j.com/", "Japan"],
      ["Nippon Travel Agency", "https://nta.co.jp/", "Japan"],
      ["Hankyu Travel International", "https://hankyu-travel.com/", "Japan"],
      ["Trip.com", "https://trip.com/", "China"],
      ["Fliggy", "https://fliggy.com/", "China"],
      ["Tongcheng Travel", "https://ly.com/", "China"],
      ["Tuniu", "https://tuniu.com/", "China"],
      ["HanaTour", "https://hanatour.com/", "South Korea"],
      ["MODETOUR", "https://modetour.com/", "South Korea"],
      ["VeryGoodTour", "https://verygoodtour.com/", "South Korea"],
      ["Phoenix Tours", "https://phoenix.com.tw/", "Taiwan"],
      ["KKday", "https://kkday.com/", "Taiwan"],
      ["Klook", "https://klook.com/"],
      ["Traveloka", "https://traveloka.com/", "Indonesia"],
      ["Pelago", "https://pelago.com/", "Singapore"],
      ["Wego", "https://wego.com/", "Singapore"],
      ["Chan Brothers Travel", "https://chanbrothers.com/", "Singapore"],
      ["Dynasty Travel", "https://dynastytravel.com.sg/", "Singapore"],
      ["EU Holidays", "https://euholidays.com.sg/", "Singapore"],
      ["Nam Ho Travel", "https://namho.com.sg/", "Singapore"],
      ["Apple Vacations", "https://applevacations.my/", "Malaysia"],
      ["Panorama Destination", "https://panorama-destination.com/", "Indonesia"],
      ["Asian Trails", "https://asiantrails.travel/", "Thailand"],
    ],
  },
  {
    id: "latin-america",
    label: "Latin America",
    seeds: [
      ["Despegar", "https://despegar.com/", "Argentina"],
      ["Decolar", "https://decolar.com/", "Brazil"],
      ["CVC Viagens", "https://cvc.com.br/", "Brazil"],
      ["Almundo", "https://almundo.com/", "Argentina"],
      ["PriceTravel", "https://pricetravel.com/", "Mexico"],
      ["Mundo Joven", "https://mundojoven.com/", "Mexico"],
      ["Aviatur", "https://aviatur.com/", "Colombia"],
      ["On Vacation", "https://onvacation.com/"],
      ["Peru Hop", "https://peruhop.com/", "Peru"],
      ["Turistik", "https://turistik.com/", "Chile"],
      ["Explora", "https://explora.com/", "Chile"],
      ["BWT Operadora", "https://bwtoperadora.com.br/", "Brazil"],
      ["Best Day", "https://bestday.com.mx/", "Mexico"],
      ["Mexitours", "https://mexitours.travel/", "Mexico"],
    ],
  },
  {
    id: "africa",
    label: "Africa",
    seeds: [
      ["Go2Africa", "https://go2africa.com/", "South Africa"],
      ["Rhino Africa", "https://rhinoafrica.com/", "South Africa"],
      ["andBeyond", "https://andbeyond.com/", "South Africa"],
      ["Wilderness", "https://wildernessdestinations.com/"],
      ["Asilia Africa", "https://asiliaafrica.com/", "Tanzania"],
      ["African Bush Camps", "https://africanbushcamps.com/", "Botswana"],
      ["Natural Selection", "https://naturalselection.travel/", "Botswana"],
      ["Yellow Zebra Safaris", "https://yellowzebrasafaris.com/"],
      ["Timbuktu Travel", "https://timbuktutravel.com/"],
      ["Ker & Downey Africa", "https://ker-downeyafrica.com/", "South Africa"],
      ["Discover Africa Safaris", "https://discoverafrica.com/", "South Africa"],
      ["African Travel, Inc.", "https://africantravelinc.com/"],
      ["Nomad Tanzania", "https://nomad-tanzania.com/", "Tanzania"],
      ["Great Safaris", "https://greatsafaris.com/"],
      ["Acacia Africa", "https://acacia-africa.com/", "South Africa"],
      ["Sunway Safaris", "https://sunway-safaris.com/", "South Africa"],
      ["ATI Holidays", "https://ati-holidays.com/", "Namibia"],
      ["African Conservation Travel", "https://africaconservationtravel.com/"],
      ["Alex Walker's Serian", "https://serian.com/"],
      ["Africa Travel Tours", "https://africatravelvicfalls.com/"],
      ["Stanley Safaris", "https://stanley-safaris.com/"],
      ["Memphis Tours", "https://memphistours.com/", "Egypt"],
      ["Egypt Tours Portal", "https://egypttoursportal.com/", "Egypt"],
      ["Dunes & Beyond", "https://dunesbeyond.com/", "Namibia"],
    ],
  },
  {
    id: "australia-new-zealand",
    label: "Australia & New Zealand",
    seeds: [
      ["Flight Centre", "https://flightcentre.com.au/", "Australia"],
      ["AAT Kings", "https://aatkings.com/", "Australia"],
      ["Inspiring Vacations", "https://inspiringvacations.com/", "Australia"],
      ["Scenic", "https://scenic.cruises/", "Australia"],
      ["APT Travel Group", "https://aptouring.com/", "Australia"],
      ["Travelmarvel", "https://travelmarvel.com/", "Australia"],
      ["Bunnik Tours", "https://bunniktours.com.au/", "Australia"],
      ["Adventure Tours Australia", "https://adventuretours.com.au/", "Australia"],
      ["Helloworld Travel", "https://helloworld.com.au/", "Australia"],
      ["Luxury Escapes", "https://luxuryescapes.com/", "Australia"],
      ["Webjet", "https://webjet.com.au/", "Australia"],
      ["TripADeal", "https://tripadeal.com.au/", "Australia"],
      ["Entire Travel Group", "https://entiretravel.com.au/", "Australia"],
      ["Viva Holidays", "https://vivaholidays.com.au/", "Australia"],
      ["House of Travel", "https://houseoftravel.co.nz/", "New Zealand"],
      ["Grand Pacific Tours", "https://grandpacifictours.com/", "New Zealand"],
      ["Active Adventures", "https://activeadventures.com/", "New Zealand"],
      ["Topdeck Travel", "https://topdeck.travel/"],
    ],
  },
];

/**
 * /packages links only to our own package pages, so there is no outside domain on
 * the page for the directory to skip; duplicates inside the list are still dropped.
 */
const pageDomains = new Set<string>();

export function buildPackageRegions(): DirectoryRegion[] {
  const seen = new Set(pageDomains);
  return SEED_REGIONS.map((region) => {
    const sites: DirectorySite[] = [];
    for (const [name, url, country] of region.seeds) {
      const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
      if (seen.has(host)) continue;
      seen.add(host);
      sites.push(country ? { name, url, country } : { name, url });
    }
    return { id: region.id, label: region.label, sites };
  }).filter((region) => region.sites.length > 0);
}

export const PACKAGE_SITE_REGIONS: DirectoryRegion[] = buildPackageRegions();

export const PACKAGE_SITE_COUNT = PACKAGE_SITE_REGIONS.reduce(
  (total, region) => total + region.sites.length,
  0,
);

/** Regions with only the sites whose name, country or region matches the query. */
export function filterPackageSiteRegions(query: string): DirectoryRegion[] {
  return filterDirectoryRegions(PACKAGE_SITE_REGIONS, query);
}
