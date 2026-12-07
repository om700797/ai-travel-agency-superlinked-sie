import {
  BUS_PLATFORMS_INDIA,
  BUS_PLATFORMS_INTERNATIONAL,
  BUS_PRIVATE_OPERATORS,
  BUS_STATE_TRANSPORT,
  PROVIDER_URLS,
} from "@/data/providers";
import { SERVICE_GROUPS } from "@/data/services";
import { filterDirectoryRegions, siteDomain } from "@/data/siteDirectory";

export { siteDomain };

export type BusSite = {
  name: string;
  url: string;
  country?: string;
};

export type BusSiteRegion = {
  id: string;
  label: string;
  sites: BusSite[];
};

/** [name, url, country?] — country comes from the parenthetical in the source list. */
type Seed = [string, string, string?];

const operatorKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .split("–")[0]
    .replace(/[^a-z0-9]/g, "");

const existingProviders = [
  ...BUS_PRIVATE_OPERATORS,
  ...BUS_STATE_TRANSPORT,
  ...BUS_PLATFORMS_INDIA,
  ...BUS_PLATFORMS_INTERNATIONAL,
];

const busServiceLinks = SERVICE_GROUPS.find((group) => group.key === "bus")?.countries ?? [];

const takenDomains = new Set<string>([
  ...Object.values(PROVIDER_URLS).map(siteDomain),
  ...existingProviders.filter((provider) => provider.url).map((provider) => siteDomain(provider.url!)),
  ...busServiceLinks.flatMap((country) => country.links.map((link) => siteDomain(link.url))),
]);

const takenNames = new Set<string>([
  ...existingProviders.map((provider) => operatorKey(provider.name)),
  ...busServiceLinks.flatMap((country) => country.links.map((link) => operatorKey(link.name))),
]);

const SEED: { id: string; label: string; sites: Seed[] }[] = [
  {
    id: "international-platforms",
    label: "International platforms",
    sites: [
      ["Busbud", "https://busbud.com/"],
      ["CheckMyBus", "https://checkmybus.com/"],
      ["Omio", "https://omio.com/"],
      ["Rome2Rio", "https://rome2rio.com/"],
      ["Bookaway", "https://bookaway.com/"],
      ["12Go Asia", "https://12go.asia/"],
      ["FlixBus", "https://flixbus.com/"],
      ["Trainline", "https://thetrainline.com/"],
      ["Easybook", "https://easybook.com/"],
      ["BusOnlineTicket", "https://busonlineticket.com/"],
      ["GetByBus", "https://getbybus.com/"],
      ["BusTicket4.me", "https://busticket4.me/"],
      ["BlaBlaCar", "https://blablacar.com/"],
      ["redBus Global", "https://redbus.com/"],
      ["RapyBus", "https://rapybus.com/"],
    ],
  },
  {
    id: "india-platforms",
    label: "India platforms",
    sites: [
      ["redBus India", "https://redbus.in/"],
      ["AbhiBus", "https://abhibus.com/"],
      ["MakeMyTrip", "https://makemytrip.com/"],
      ["Goibibo", "https://goibibo.com/"],
      ["Paytm Bus", "https://tickets.paytm.com/"],
      ["ixigo", "https://ixigo.com/"],
      ["EaseMyTrip", "https://easemytrip.com/"],
      ["Yatra", "https://yatra.com/"],
      ["Cleartrip", "https://cleartrip.com/"],
      ["Travelyaari", "https://travelyaari.com/"],
      ["BusIndia", "https://busindia.com/"],
      ["Via", "https://via.com/"],
      ["eTravelSmart", "https://etravelsmart.com/"],
      ["OrangeBus", "https://orangebus.org/"],
      ["BusScan", "https://busscan.in/"],
    ],
  },
  {
    id: "india-operators",
    label: "India private operators",
    sites: [
      ["Kalpana Travels Kanpur", "https://kalpanatravels.in/"],
      ["Raj Kalpana Travels", "https://rajkalpanatravels.com/"],
      ["Kanpur Kalpana Travels", "https://bookkalpanabus.com/"],
      ["Safar Express", "https://safarexpressbus.com/"],
      ["Samay Shatabdi", "https://samayshatabditravels.com/"],
      ["Shatabdi Travels", "https://shatabditravel.com/"],
      ["Hans Travels", "https://hanstravel.in/"],
      ["Laxmi Holidays", "https://laxmiholidays.com/"],
      ["Gola Bus Service", "https://golabus.in/"],
      ["RS Yadav", "https://rsyadavbus.in/"],
      ["IntrCity SmartBus", "https://intrcity.com/"],
      ["Zingbus", "https://zingbus.com/"],
      ["NueGo", "https://nuego.in/"],
      ["FreshBus", "https://freshbus.com/"],
      ["FlixBus India", "https://flixbus.in/"],
      ["YoloBus", "https://yolobus.in/"],
      ["VRL Travels", "https://vrlbus.in/"],
      ["SRS Travels", "https://srsbooking.com/"],
      ["Orange Travels", "https://orangetravels.in/"],
      ["Kallada Travels", "https://kalladatravels.com/"],
      ["Parveen Travels", "https://parveentravels.com/"],
      ["Shrinath Travels", "https://shrinath.biz/"],
      ["Chartered Bus", "https://charteredbus.in/"],
      ["Patel Eagle Travels", "https://pateleagle.in/"],
      ["Gujarat Travels", "https://gujarattravels.co.in/"],
      ["Shreenath Travellers", "https://shreenathbus.com/"],
    ],
  },
  {
    id: "india-rtc",
    label: "India government RTCs",
    sites: [
      ["UPSRTC – Uttar Pradesh", "https://uptransport.upsdc.gov.in/"],
      ["RSRTC – Rajasthan", "https://rsrtconline.rajasthan.gov.in/"],
      ["MSRTC – Maharashtra", "https://msrtc.maharashtra.gov.in/"],
      ["GSRTC – Gujarat", "https://gsrtc.in/"],
      ["KSRTC – Karnataka", "https://ksrtc.in/"],
      ["Kerala RTC", "https://onlineksrtcswift.com/"],
      ["APSRTC – Andhra Pradesh", "https://apsrtconline.in/"],
      ["TGSRTC – Telangana", "https://tgsrtcbus.in/"],
      ["HRTC – Himachal Pradesh", "https://hrtchp.com/"],
      ["UTC – Uttarakhand", "https://utconline.uk.gov.in/"],
      ["OSRTC – Odisha", "https://osrtc.in/"],
      ["ASTC – Assam", "https://astc.assam.gov.in/"],
      ["CTU – Chandigarh", "https://chdctu.gov.in/"],
      ["Kadamba – Goa", "https://ktclgoa.com/"],
      ["NBSTC – West Bengal", "https://nbstc.in/"],
      ["WBTC – West Bengal", "https://wbtconline.in/"],
      ["Tamil Nadu SETC", "https://tnstc.in/"],
    ],
  },
  {
    id: "usa-canada",
    label: "USA & Canada",
    sites: [
      ["Greyhound", "https://greyhound.com/"],
      ["Megabus", "https://megabus.com/"],
      ["Wanderu", "https://wanderu.com/"],
      ["Peter Pan Bus", "https://peterpanbus.com/"],
      ["Trailways", "https://trailways.com/"],
      ["OurBus", "https://ourbus.com/"],
      ["RedCoach", "https://redcoachusa.com/"],
      ["Jefferson Lines", "https://jeffersonlines.com/"],
      ["Indian Trails", "https://indiantrails.com/"],
      ["Concord Coach Lines", "https://concordcoachlines.com/"],
      ["Dartmouth Coach", "https://dartmouthcoach.com/"],
      ["C&J Bus Lines", "https://ridecj.com/"],
      ["Martz Bus", "https://martzbus.com/"],
      ["Salt Lake Express", "https://saltlakeexpress.com/"],
      ["Rider Express", "https://riderexpress.ca/"],
      ["Red Arrow", "https://redarrow.ca/"],
      ["Ebus", "https://myebus.ca/"],
      ["Maritime Bus", "https://maritimebus.com/"],
      ["Ontario Northland", "https://ontarionorthland.ca/"],
      ["Orléans Express", "https://orleansexpress.com/"],
      ["Coach Canada", "https://coachcanada.com/"],
      ["The Canada Bus", "https://thecanadabus.com/"],
    ],
  },
  {
    id: "europe",
    label: "Europe",
    sites: [
      ["National Express", "https://nationalexpress.com/", "UK"],
      ["Megabus UK", "https://megabus.com/", "UK"],
      ["Scottish Citylink", "https://citylink.co.uk/", "UK"],
      ["Stagecoach", "https://stagecoachbus.com/", "UK"],
      ["Bus Éireann", "https://buseireann.ie/", "Ireland"],
      ["Aircoach", "https://aircoach.ie/", "Ireland"],
      ["Citylink", "https://citylink.ie/", "Ireland"],
      ["ALSA", "https://alsa.com/", "Spain"],
      ["Avanza", "https://avanzabus.com/", "Spain"],
      ["Monbus", "https://monbus.es/", "Spain"],
      ["Socibus", "https://socibus.es/", "Spain"],
      ["BlaBlaCar Bus", "https://blablacar.fr/", "France/Europe"],
      ["Itabus", "https://itabus.it/", "Italy"],
      ["MarinoBus", "https://marinobus.it/", "Italy"],
      ["Autolinee Federico", "https://autolineefederico.it/", "Italy"],
      ["Rede Expressos", "https://rede-expressos.pt/", "Portugal"],
      ["Gipsyy", "https://gipsyy.com/", "Portugal"],
      ["RegioJet", "https://regiojet.com/", "Czech Republic"],
      ["Leo Express", "https://leoexpress.com/", "Czech Republic"],
      ["Lux Express", "https://luxexpress.eu/", "Estonia"],
      ["Ecolines", "https://ecolines.net/", "Latvia"],
      ["Toks", "https://toks.lt/", "Lithuania"],
      ["INFOBUS", "https://infobus.eu/", "Eastern Europe"],
      ["Sindbad", "https://sindbad.pl/", "Poland"],
      ["E-podroznik", "https://e-podroznik.pl/", "Poland"],
      ["Arriva", "https://arriva.com.hr/", "Croatia"],
      ["GetByBus regional", "https://getbybus.com/", "Croatia/Balkans"],
      ["Union Ivkoni", "https://union-ivkoni.com/", "Bulgaria"],
      ["Arda Tur", "https://ardatur.bg/", "Bulgaria"],
      ["Autogari", "https://autogari.ro/", "Romania"],
      ["KTEL", "https://ktel.org/", "Greece"],
      ["Vy Bus", "https://vy.no/", "Norway"],
      ["NOR-WAY", "https://nor-way.no/", "Norway"],
      ["Matkahuolto", "https://matkahuolto.fi/", "Finland"],
      ["OnniBus", "https://onnibus.com/", "Finland"],
      ["VY Bus4You", "https://bus4you.se/", "Sweden"],
      ["Kombardo Expressen", "https://kombardoexpressen.dk/", "Denmark"],
      ["Obilet", "https://obilet.com/", "Turkey"],
      ["Kamil Koç", "https://kamilkoc.com.tr/", "Turkey"],
      ["Metro Turizm", "https://metroturizm.com.tr/", "Turkey"],
      ["Pamukkale Turizm", "https://pamukkale.com.tr/", "Turkey"],
      ["Tutu", "https://tutu.ru/", "Russia"],
      ["Avtovokzaly", "https://avtovokzaly.ru/", "Russia"],
    ],
  },
  {
    id: "asia",
    label: "Asia",
    sites: [
      ["redBus Malaysia", "https://redbus.my/", "Malaysia"],
      ["redBus Singapore", "https://redbus.sg/", "Singapore"],
      ["redBus Indonesia", "https://redbus.id/", "Indonesia"],
      ["CatchThatBus", "https://catchthatbus.com/", "Malaysia"],
      ["Aeroline", "https://aeroline.com.my/", "Malaysia"],
      ["Transtar Travel", "https://transtar.travel/", "Singapore"],
      ["Klook", "https://klook.com/", "Asia"],
      ["Traveloka", "https://traveloka.com/", "Indonesia/Asia"],
      ["Tiket.com", "https://tiket.com/", "Indonesia"],
      ["DAMRI", "https://damri.co.id/", "Indonesia"],
      ["Rosalia Indah", "https://rosalia-indah.co.id/", "Indonesia"],
      ["BusOnlineTicket Thailand", "https://busonlineticket.co.th/", "Thailand"],
      ["Nakhonchai Air", "https://nakhonchaiair.com/", "Thailand"],
      ["The Transport Co.", "https://transport.co.th/", "Thailand"],
      ["Vexere", "https://vexere.com/", "Vietnam"],
      ["Baolau", "https://baolau.com/", "Vietnam/Asia"],
      ["FUTA Bus Lines", "https://futabus.vn/", "Vietnam"],
      ["BookMeBus", "https://bookmebus.com/", "Cambodia"],
      ["Giant Ibis", "https://giantibis.com/", "Cambodia"],
      ["JJ Express", "https://jjexpress.net/", "Myanmar"],
      ["Myanmar Bus Ticket", "https://myanmarbusticket.com/", "Myanmar"],
      ["PHBus", "https://phbus.com/", "Philippines"],
      ["Victory Liner", "https://victoryliner.com/", "Philippines"],
      ["Biyaheroes", "https://biyaheroes.com/", "Philippines"],
      ["Willer Travel", "https://willer-travel.com/", "Japan"],
      ["Japan Bus Online", "https://japanbusonline.com/", "Japan"],
      ["Japan Bus Lines", "https://japanbuslines.com/", "Japan"],
      ["Kosokubus", "https://kosokubus.com/", "Japan"],
      ["Kobus", "https://kobus.co.kr/", "South Korea"],
      ["TxBus", "https://txbus.t-money.co.kr/", "South Korea"],
      ["BusTago", "https://bustago.or.kr/", "South Korea"],
      ["Kuo-Kuang Bus", "https://kingbus.com.tw/", "Taiwan"],
      ["Trip.com", "https://trip.com/", "China/Asia"],
      ["BusSewa", "https://bussewa.com/", "Nepal"],
      ["Bookme", "https://bookme.pk/", "Pakistan"],
      ["Sastaticket", "https://sastaticket.pk/", "Pakistan"],
      ["Daewoo Express", "https://daewoo.com.pk/", "Pakistan"],
      ["Faisal Movers", "https://faisalmovers.com/", "Pakistan"],
      ["Shohoz", "https://shohoz.com/", "Bangladesh"],
      ["BDTickets", "https://bdtickets.com/", "Bangladesh"],
      ["Jatri", "https://jatri.co/", "Bangladesh"],
      ["SLTB", "https://sltb.lk/", "Sri Lanka"],
    ],
  },
  {
    id: "middle-east",
    label: "Middle East",
    sites: [
      ["SAPTCO", "https://saptco.com.sa/", "Saudi Arabia"],
      ["Northwest BUS", "https://nwbus.sa/", "Saudi Arabia"],
      ["RTA", "https://rta.ae/", "UAE"],
      ["Mowasalat", "https://mowasalat.com/", "Qatar"],
      ["Mwasalat", "https://mwasalat.om/", "Oman"],
      ["Bahrain Bus", "https://bahrainbus.bh/", "Bahrain"],
      ["CityBus", "https://citybuskw.com/", "Kuwait"],
      ["JETT", "https://jett.com.jo/", "Jordan"],
      ["Egged", "https://egged.co.il/", "Israel"],
      ["Dan", "https://dan.co.il/", "Israel"],
      ["Alibaba Travel", "https://alibaba.ir/", "Iran"],
    ],
  },
  {
    id: "latin-america",
    label: "Latin America",
    sites: [
      ["ClickBus Mexico", "https://clickbus.com.mx/", "Mexico"],
      ["ADO", "https://ado.com.mx/", "Mexico"],
      ["ETN", "https://etn.com.mx/", "Mexico"],
      ["Primera Plus", "https://primeraplus.com.mx/", "Mexico"],
      ["Estrella Blanca", "https://estrellablanca.com.mx/", "Mexico"],
      ["Tufesa", "https://tufesa.com.mx/", "Mexico/USA"],
      ["ClickBus Brazil", "https://clickbus.com.br/", "Brazil"],
      ["Buser", "https://buser.com.br/", "Brazil"],
      ["Quero Passagem", "https://queropassagem.com.br/", "Brazil"],
      ["DeÔnibus", "https://deonibus.com/", "Brazil"],
      ["1001", "https://autoviacao1001.com.br/", "Brazil"],
      ["Expresso Guanabara", "https://expressoguanabara.com.br/", "Brazil"],
      ["Plataforma 10", "https://plataforma10.com/", "Argentina"],
      ["Central de Pasajes", "https://centraldepasajes.com.ar/", "Argentina"],
      ["Voyenbus", "https://voyenbus.com/", "Argentina"],
      ["Flecha Bus", "https://flechabus.com.ar/", "Argentina"],
      ["Via Bariloche", "https://viabariloche.com.ar/", "Argentina"],
      ["Recorrido", "https://recorrido.cl/", "Chile"],
      ["Kupos", "https://kupos.cl/", "Chile"],
      ["Turbus", "https://turbus.cl/", "Chile"],
      ["Pullman Bus", "https://pullmanbus.cl/", "Chile"],
      ["redBus Peru", "https://redbus.pe/", "Peru"],
      ["Cruz del Sur", "https://cruzdelsur.com.pe/", "Peru"],
      ["Civa", "https://civa.com.pe/", "Peru"],
      ["Oltursa", "https://oltursa.pe/", "Peru"],
      ["redBus Colombia", "https://redbus.co/", "Colombia"],
      ["Pinbus", "https://pinbus.com/", "Colombia"],
      ["Bolivariano", "https://bolivariano.com.co/", "Colombia"],
      ["Expreso Brasilia", "https://expresobrasilia.com/", "Colombia"],
      ["BusTickets", "https://ticketsbolivia.com/", "Bolivia"],
      ["Tica Bus", "https://ticabus.com/", "Central America"],
      ["Transnica", "https://transnica.com/", "Costa Rica/Nicaragua"],
    ],
  },
  {
    id: "africa",
    label: "Africa",
    sites: [
      ["Intercape", "https://intercape.co.za/", "South Africa"],
      ["Greyhound South Africa", "https://greyhound.co.za/", "South Africa"],
      ["Computicket", "https://computicket.com/", "South Africa"],
      ["BuuPass", "https://buupass.com/", "Kenya"],
      ["Modern Coast", "https://modern.co.ke/", "East Africa"],
      ["GIG Mobility", "https://gigm.com/", "Nigeria"],
      ["GUO Transport", "https://guotransport.com/", "Nigeria"],
      ["ABC Transport", "https://abctransport.com/", "Nigeria"],
      ["Peace Mass Transit", "https://pmt.ng/", "Nigeria"],
      ["Go Bus", "https://go-bus.com/", "Egypt"],
      ["Blue Bus", "https://bluebus.com.eg/", "Egypt"],
      ["CTM", "https://ctm.ma/", "Morocco"],
      ["Markoub", "https://markoub.ma/", "Morocco"],
      ["Supratours", "https://supratours.ma/", "Morocco"],
      ["MyBusSeat", "https://mybusseat.africa/", "Africa"],
    ],
  },
  {
    id: "australia-nz",
    label: "Australia & New Zealand",
    sites: [
      ["Greyhound Australia", "https://greyhound.com.au/"],
      ["Premier Motor Service", "https://premierms.com.au/"],
      ["Firefly Express", "https://fireflyexpress.com.au/"],
      ["V/Line", "https://vline.com.au/"],
      ["NSW TrainLink", "https://transportnsw.info/"],
      ["Transwa", "https://transwa.wa.gov.au/"],
      ["AusBus", "https://aus-bus.com/"],
      ["InterCity New Zealand", "https://intercity.co.nz/"],
      ["GreatSights", "https://greatsights.co.nz/"],
    ],
  },
];

/**
 * Sites that are not yet listed in the platforms/operators data. Anything whose
 * domain (or operator name) is already listed there is skipped, and a domain
 * that appears in two regions only keeps its first entry.
 */
function buildRegions(): BusSiteRegion[] {
  const seenDomains = new Set(takenDomains);
  return SEED.map((region) => ({
    id: region.id,
    label: region.label,
    sites: region.sites
      .map(([name, url, country]) => ({ name, url, country }))
      .filter((site) => {
        const domain = siteDomain(site.url);
        if (seenDomains.has(domain)) return false;
        if (takenNames.has(operatorKey(site.name))) return false;
        seenDomains.add(domain);
        return true;
      }),
  }));
}

export const BUS_SITE_REGIONS: BusSiteRegion[] = buildRegions().filter(
  (region) => region.sites.length > 0,
);

export const BUS_SITE_COUNT = BUS_SITE_REGIONS.reduce(
  (total, region) => total + region.sites.length,
  0,
);

/** Regions with only the sites whose name, country or region matches the query. */
export function filterBusSiteRegions(query: string): BusSiteRegion[] {
  return filterDirectoryRegions(BUS_SITE_REGIONS, query);
}
