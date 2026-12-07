import { filterDirectoryRegions, type DirectoryRegion, type DirectorySite } from "@/data/siteDirectory";
import { SERVICE_GROUPS } from "@/data/services";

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
    label: "International booking platforms",
    seeds: [
      ["Trainline", "https://thetrainline.com/"],
      ["Rail Europe", "https://raileurope.com/"],
      ["Omio", "https://omio.com/"],
      ["12Go", "https://12go.asia/"],
      ["Rome2Rio", "https://rome2rio.com/"],
      ["Rail Ninja", "https://rail.ninja/"],
      ["ItaliaRail", "https://italiarail.com/"],
      ["Eurail", "https://eurail.com/"],
      ["Interrail", "https://interrail.com/"],
      ["HappyRail", "https://happyrail.com/"],
      ["Wanderu", "https://wanderu.com/"],
      ["TrainPal", "https://mytrainpal.com/"],
      ["Trip.com Trains", "https://trip.com/"],
      ["Kiwi.com", "https://kiwi.com/"],
      ["Rail Monsters", "https://railmonsters.com/"],
      ["ACP Rail", "https://acprail.com/"],
      ["RailClick", "https://railclick.com/"],
      ["B-Europe", "https://b-europe.com/"],
      ["Traintickets.com", "https://traintickets.com/"],
    ],
  },
  {
    id: "india-platforms",
    label: "India booking platforms",
    seeds: [
      ["IRCTC", "https://irctc.co.in/", "India"],
      ["Indian Railways", "https://indianrailways.gov.in/", "India"],
      ["IRCTC Tourism", "https://irctctourism.com/", "India"],
      ["RailYatri", "https://railyatri.in/", "India"],
      ["ConfirmTkt", "https://confirmtkt.com/", "India"],
      ["ixigo Trains", "https://ixigo.com/", "India"],
      ["MakeMyTrip Trains", "https://makemytrip.com/", "India"],
      ["RailMitra", "https://railmitra.com/", "India"],
      ["EaseMyTrip Trains", "https://easemytrip.com/", "India"],
    ],
  },
  {
    id: "national-operators",
    label: "National railway operators",
    seeds: [
      ["Konkan Railway", "https://konkanrailway.com/", "India"],
      ["Delhi Metro Rail Corporation", "https://delhimetrorail.com/", "India"],
      ["Mumbai Metro One", "https://reliancemumbaimetro.com/", "India"],
      ["Kolkata Metro Railway", "https://mtp.indianrailways.gov.in/", "India"],
      ["Chennai Metro Rail", "https://chennaimetrorail.org/", "India"],
      ["Bangalore Metro Rail Corporation", "https://bmrc.co.in/", "India"],
      ["Hyderabad Metro Rail", "https://ltmetro.com/", "India"],
      ["Amtrak", "https://amtrak.com/", "USA"],
      ["Alaska Railroad", "https://alaskarailroad.com/", "USA"],
      ["Brightline", "https://gobrightline.com/", "USA"],
      ["Metrolink", "https://metrolinktrains.com/", "USA"],
      ["Caltrain", "https://caltrain.com/", "USA"],
      ["MARC Train", "https://mta.maryland.gov/", "USA"],
      ["NJ Transit", "https://njtransit.com/", "USA"],
      ["Long Island Rail Road", "https://mta.info/", "USA"],
      ["VIA Rail Canada", "https://viarail.ca/", "Canada"],
      ["GO Transit", "https://gotransit.com/", "Canada"],
      ["Rocky Mountaineer", "https://rockymountaineer.com/", "Canada"],
      ["Ontario Northland", "https://ontarionorthland.ca/", "Canada"],
      ["Exo", "https://exo.quebec/", "Canada"],
      ["National Rail", "https://nationalrail.co.uk/", "UK"],
      ["Avanti West Coast", "https://avantiwestcoast.co.uk/", "UK"],
      ["LNER", "https://lner.co.uk/", "UK"],
      ["Great Western Railway", "https://gwr.com/", "UK"],
      ["CrossCountry", "https://crosscountrytrains.co.uk/", "UK"],
      ["Northern Trains", "https://northernrailway.co.uk/", "UK"],
      ["TransPennine Express", "https://tpexpress.co.uk/", "UK"],
      ["East Midlands Railway", "https://eastmidlandsrailway.co.uk/", "UK"],
      ["West Midlands Railway", "https://westmidlandsrailway.co.uk/", "UK"],
      ["Chiltern Railways", "https://chilternrailways.co.uk/", "UK"],
      ["Greater Anglia", "https://greateranglia.co.uk/", "UK"],
      ["Southeastern", "https://southeasternrailway.co.uk/", "UK"],
      ["c2c", "https://c2c-online.co.uk/", "UK"],
      ["Thameslink", "https://thameslinkrailway.com/", "UK"],
      ["ScotRail", "https://scotrail.co.uk/", "UK"],
      ["Transport for Wales Rail", "https://tfw.wales/", "UK"],
      ["Caledonian Sleeper", "https://sleeper.scot/", "UK"],
      ["Eurostar", "https://eurostar.com/"],
      ["Grand Central", "https://grandcentralrail.com/", "UK"],
      ["Hull Trains", "https://hulltrains.co.uk/", "UK"],
      ["Lumo", "https://lumo.co.uk/", "UK"],
      ["Heathrow Express", "https://heathrowexpress.com/", "UK"],
      ["Stansted Express", "https://stanstedexpress.com/", "UK"],
    ],
  },
  {
    id: "europe-operators",
    label: "Europe: operators by country",
    seeds: [
      ["Austrian Federal Railways (ÖBB)", "https://oebb.at/", "Austria"],
      ["WESTbahn", "https://westbahn.at/", "Austria"],
      ["SNCB / NMBS", "https://belgiantrain.be/", "Belgium"],
      ["Bulgarian State Railways (BDZ)", "https://bdz.bg/", "Bulgaria"],
      ["Croatian Railways Passenger Transport (HŽPP)", "https://hzpp.hr/", "Croatia"],
      ["České dráhy (ČD)", "https://cd.cz/", "Czechia"],
      ["RegioJet", "https://regiojet.com/", "Czechia"],
      ["Leo Express", "https://leoexpress.com/", "Czechia"],
      ["Danish State Railways (DSB)", "https://dsb.dk/", "Denmark"],
      ["Elron", "https://elron.ee/", "Estonia"],
      ["VR Group", "https://vr.fi/", "Finland"],
      ["SNCF", "https://groupe-sncf.com/", "France"],
      ["SNCF Voyageurs", "https://sncf-voyageurs.com/", "France"],
      ["OUIGO", "https://ouigo.com/", "France"],
      ["Trenitalia France", "https://trenitalia.fr/", "France"],
      ["Deutsche Bahn (DB)", "https://bahn.de/", "Germany"],
      ["FlixTrain", "https://flixtrain.com/", "Germany"],
      ["Transdev Germany", "https://transdev.de/", "Germany"],
      ["National Express Germany", "https://nationalexpress.de/", "Germany"],
      ["Metronom", "https://der-metronom.de/", "Germany"],
      ["Hellenic Train", "https://hellenictrain.gr/", "Greece"],
      ["MÁV Group", "https://mavcsoport.hu/", "Hungary"],
      ["GYSEV / Raaberbahn", "https://gysev.hu/", "Hungary"],
      ["Iarnród Éireann (Irish Rail)", "https://irishrail.ie/", "Ireland"],
      ["Translink Northern Ireland", "https://translink.co.uk/", "UK"],
      ["Trenitalia", "https://trenitalia.com/", "Italy"],
      ["Italo", "https://italotreno.com/", "Italy"],
      ["Ferrovie del Sud Est", "https://fssudest.it/", "Italy"],
      ["Trenord", "https://trenord.it/", "Italy"],
      ["Vivi", "https://vivi.lv/", "Latvia"],
      ["LTG Link", "https://ltglink.lt/", "Lithuania"],
      ["CFL", "https://cfl.lu/", "Luxembourg"],
      ["Nederlandse Spoorwegen (NS)", "https://ns.nl/", "Netherlands"],
      ["Vy", "https://vy.no/", "Norway"],
      ["Go-Ahead Nordic", "https://go-aheadnordic.no/", "Norway"],
      ["SJ Norge", "https://sj.no/", "Norway"],
      ["Entur", "https://entur.no/", "Norway"],
      ["PKP Intercity", "https://intercity.pl/", "Poland"],
      ["Polregio", "https://polregio.pl/", "Poland"],
      ["Koleje Mazowieckie", "https://mazowieckie.com.pl/", "Poland"],
      ["Koleje Śląskie", "https://kolejeslaskie.pl/", "Poland"],
      ["Comboios de Portugal (CP)", "https://cp.pt/", "Portugal"],
      ["CFR Călători", "https://cfrcalatori.ro/", "Romania"],
      ["Regio Călători", "https://regiocalatori.ro/", "Romania"],
      ["Astra Trans Carpatic", "https://astratranscarpatic.ro/", "Romania"],
      ["Srbija Voz", "https://srbijavoz.rs/", "Serbia"],
      ["Železničná spoločnosť Slovensko (ZSSK)", "https://zssk.sk/", "Slovakia"],
      ["Slovenske železnice (SŽ)", "https://sz.si/", "Slovenia"],
      ["Renfe", "https://renfe.com/", "Spain"],
      ["Iryo", "https://iryo.eu/", "Spain"],
      ["Euskotren", "https://euskotren.eus/", "Spain"],
      ["FGC (Ferrocarrils de la Generalitat de Catalunya)", "https://fgc.cat/", "Spain"],
      ["SJ", "https://sj.se/", "Sweden"],
      ["Snälltåget", "https://snalltaget.se/", "Sweden"],
      ["VR Snabbtåg", "https://vrresa.se/", "Sweden"],
      ["Swiss Federal Railways (SBB)", "https://sbb.ch/", "Switzerland"],
      ["BLS", "https://bls.ch/", "Switzerland"],
      ["Rhätische Bahn (RhB)", "https://rhb.ch/", "Switzerland"],
      ["Matterhorn Gotthard Bahn", "https://matterhorngotthardbahn.ch/", "Switzerland"],
      ["Montreux Oberland Bernois Railway (MOB)", "https://mob.ch/", "Switzerland"],
      ["TCDD Taşımacılık", "https://tcddtasimacilik.gov.tr/", "Turkey"],
      ["İZBAN", "https://izban.com.tr/", "Turkey"],
      ["Ukrainian Railways (Ukrzaliznytsia)", "https://uz.gov.ua/", "Ukraine"],
      ["Russian Railways (RZD)", "https://rzd.ru/", "Russia"],
      ["Grand Service Express", "https://grandtrain.ru/", "Russia"],
      ["Željeznice Federacije BiH", "https://zfbh.ba/", "Bosnia & Herzegovina"],
      ["Željeznice Republike Srpske", "https://zrs-rs.com/", "Bosnia & Herzegovina"],
      ["ŽPCG", "https://zpcg.me/", "Montenegro"],
      ["Makedonski Železnici Transport", "https://mzt.mk/", "North Macedonia"],
      ["Hekurudha Shqiptare", "https://hekurudha.al/", "Albania"],
      ["Georgian Railway", "https://railway.ge/", "Georgia"],
      ["South Caucasus Railway", "https://railway.am/", "Armenia"],
      ["Azerbaijan Railways", "https://ady.az/", "Azerbaijan"],
      ["Uzbekistan Railways", "https://railway.uz/", "Uzbekistan"],
    ],
  },
  {
    id: "asia-operators",
    label: "East and Southeast Asia",
    seeds: [
      ["China State Railway Group", "https://china-railway.com.cn/", "China"],
      ["China Railway 12306", "https://12306.cn/", "China"],
      ["Hong Kong MTR", "https://mtr.com.hk/", "Hong Kong"],
      ["JR Shikoku", "https://jr-shikoku.co.jp/", "Japan"],
      ["Odakyu Electric Railway", "https://odakyu.jp/", "Japan"],
      ["Korail", "https://letskorail.com/", "South Korea"],
      ["SR (SRT High-Speed Rail)", "https://korail.com/", "South Korea"],
      ["Seoul Metro", "https://seoulmetro.co.kr/", "South Korea"],
      ["State Railway of Thailand", "https://railway.co.th/", "Thailand"],
      ["SRT Electrified Train", "https://srtet.co.th/", "Thailand"],
      ["Keretapi Tanah Melayu (KTMB)", "https://ktmb.com.my/", "Malaysia"],
      ["MRT Corp Malaysia", "https://mymrt.com.my/", "Malaysia"],
      ["SMRT Trains", "https://smrt.com.sg/", "Singapore"],
      ["SBS Transit Rail", "https://sbstransit.com.sg/", "Singapore"],
      ["Kereta Api Indonesia (KAI)", "https://kai.id/", "Indonesia"],
      ["KAI Commuter", "https://commuterline.id/", "Indonesia"],
      ["Whoosh (KCIC)", "https://kcic.co.id/", "Indonesia"],
      ["Vietnam Railways", "https://dsvn.vn/", "Vietnam"],
      ["Philippine National Railways", "https://pnr.gov.ph/", "Philippines"],
      ["Light Rail Manila Corporation", "https://lrmc.ph/", "Philippines"],
      ["Metro Rail Transit Corporation", "https://dotrmrt3.gov.ph/", "Philippines"],
      ["Myanmar Railways", "https://railways.gov.mm/", "Myanmar"],
    ],
  },
  {
    id: "middle-east",
    label: "Middle East",
    seeds: [
      ["Saudi Arabia Railways (SAR)", "https://sar.com.sa/", "Saudi Arabia"],
      ["Etihad Rail", "https://etihadrail.ae/", "UAE"],
      ["Israel Railways", "https://rail.co.il/", "Israel"],
      ["Qatar Rail", "https://qr.com.qa/", "Qatar"],
      ["Jordan Hejaz Railway", "https://jhr.gov.jo/", "Jordan"],
      ["Iraqi Republic Railways", "https://scr.gov.iq/", "Iraq"],
      ["Tehran Urban and Suburban Railway", "https://metro.tehran.ir/", "Iran"],
    ],
  },
  {
    id: "latin-america",
    label: "Latin America",
    seeds: [
      ["Trenes Argentinos", "https://argentina.gob.ar/", "Argentina"],
      ["Ferrocarriles del Estado (EFE Chile)", "https://efe.cl/", "Chile"],
      ["Ferrocarril Central Andino", "https://ferrocarrilcentral.com.pe/", "Peru"],
      ["CPTM", "https://cptm.sp.gov.br/", "Brazil"],
      ["Metrô de São Paulo", "https://metro.sp.gov.br/", "Brazil"],
      ["MetrôRio", "https://metrorio.com.br/", "Brazil"],
      ["Tren Maya", "https://trenmaya.gob.mx/", "Mexico"],
      ["Tren del Valle", "https://trenesargentinos.gob.ar/", "Argentina"],
    ],
  },
  {
    id: "africa",
    label: "Africa",
    seeds: [
      ["South African Passenger Rail Agency (PRASA)", "https://prasa.com/", "South Africa"],
      ["Gautrain", "https://gautrain.co.za/", "South Africa"],
      ["Egyptian National Railways", "https://enr.gov.eg/", "Egypt"],
      ["ONCF Morocco", "https://oncf.ma/", "Morocco"],
      ["SNTF Algeria", "https://sntf.dz/", "Algeria"],
      ["Société Nationale des Chemins de Fer Tunisiens (SNCFT)", "https://sncft.com.tn/", "Tunisia"],
      ["Ethiopian Railway Corporation", "https://erc.gov.et/", "Ethiopia"],
      ["Kenya Railways", "https://krc.co.ke/", "Kenya"],
      ["Tanzania Railways Corporation", "https://trc.co.tz/", "Tanzania"],
      ["TAZARA Railway", "https://tazarasite.com/", "Tanzania"],
      ["Uganda Railways Corporation", "https://urc.go.ug/", "Uganda"],
      ["Nigeria Railway Corporation", "https://nrc.gov.ng/", "Nigeria"],
      ["Ghana Railway Development Authority", "https://grda.gov.gh/", "Ghana"],
      ["TransNamib", "https://transnamib.com.na/", "Namibia"],
      ["Zambia Railways", "https://zrl.com.zm/", "Zambia"],
      ["Madagascar Railways (Madarail)", "https://madarail.mg/", "Madagascar"],
      ["Senegalese Railways", "https://cfs.sn/", "Senegal"],
      ["Mauritania Railway (SNIM)", "https://snim.com/", "Mauritania"],
    ],
  },
  {
    id: "oceania",
    label: "Australia and New Zealand",
    seeds: [
      ["NSW TrainLink", "https://transportnsw.info/", "Australia"],
      ["Queensland Rail Travel", "https://queenslandrailtravel.com.au/", "Australia"],
      ["V/Line", "https://vline.com.au/", "Australia"],
      ["Metro Trains Melbourne", "https://metrotrains.com.au/", "Australia"],
      ["Adelaide Metro", "https://adelaidemetro.com.au/", "Australia"],
      ["Transwa", "https://transwa.wa.gov.au/", "Australia"],
      ["Journey Beyond Rail", "https://journeybeyondrail.com.au/", "Australia"],
      ["KiwiRail", "https://kiwirail.co.nz/", "New Zealand"],
      ["Great Journeys New Zealand", "https://greatjourneysnz.com/", "New Zealand"],
      ["Auckland Transport Rail", "https://at.govt.nz/", "New Zealand"],
      ["Metlink Wellington", "https://metlink.org.nz/", "New Zealand"],
      ["Dunedin Railways", "https://dunedinrailways.co.nz/", "New Zealand"],
    ],
  },
];

/** Domains already listed on /trains as operator links — the directory never repeats them. */
const pageDomains = new Set(
  (SERVICE_GROUPS.find((group) => group.key === "train")?.countries ?? [])
    .filter((country) => country.country === "India")
    .flatMap((country) => country.links)
    .map((link) => new URL(link.url).hostname.toLowerCase().replace(/^www\./, "")),
);

export function buildTrainRegions(): DirectoryRegion[] {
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

export const TRAIN_SITE_REGIONS: DirectoryRegion[] = buildTrainRegions();

export const TRAIN_SITE_COUNT = TRAIN_SITE_REGIONS.reduce(
  (total, region) => total + region.sites.length,
  0,
);

/** Regions with only the sites whose name, country or region matches the query. */
export function filterTrainSiteRegions(query: string): DirectoryRegion[] {
  return filterDirectoryRegions(TRAIN_SITE_REGIONS, query);
}
