import { filterDirectoryRegions, type DirectoryRegion, type DirectorySite } from "@/data/siteDirectory";
import { CAR_RENTALS } from "@/data/providers";

/** [name, url, country?] — country is the home market where the service is national. */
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
      ["Uber", "https://uber.com/"],
      ["Bolt", "https://bolt.eu/"],
      ["inDrive", "https://indrive.com/"],
      ["DiDi", "https://didiglobal.com/"],
      ["Grab", "https://grab.com/"],
      ["Careem", "https://careem.com/"],
      ["Cabify", "https://cabify.com/"],
      ["FREE NOW", "https://free-now.com/"],
      ["Yango", "https://yango.com/"],
      ["Maxim", "https://taximaxim.com/"],
      ["BlaBlaCar", "https://blablacar.com/"],
      ["Blacklane", "https://blacklane.com/"],
      ["SIXT ride", "https://sixt.com/"],
      ["Wheely", "https://wheely.com/"],
      ["GetTransfer", "https://gettransfer.com/"],
      ["Welcome Pickups", "https://welcomepickups.com/"],
      ["Jayride", "https://jayride.com/"],
      ["Airport Taxis", "https://airporttaxis.com/"],
      ["Kiwitaxi", "https://kiwitaxi.com/"],
      ["Mozio", "https://mozio.com/"],
      ["Talixo", "https://talixo.com/"],
      ["Intui.travel", "https://intui.travel/"],
      ["Welcome Taxi", "https://welcome.taxi/"],
    ],
  },
  {
    id: "india",
    label: "India: cabs, autos & bike taxis",
    seeds: [
      ["Ola Cabs", "https://olacabs.com/", "India"],
      ["Rapido", "https://rapido.bike/", "India"],
      ["Jugnoo", "https://jugnoo.in/", "India"],
      ["Mega Cabs", "https://megacabs.com/", "India"],
      ["Savaari Car Rentals", "https://savaari.com/", "India"],
      ["Gozo Cabs", "https://gozocabs.com/", "India"],
      ["CabBazar", "https://cabbazar.com/", "India"],
      ["OneWay.Cab", "https://oneway.cab/", "India"],
      ["GoCab", "https://gocab.co.in/", "India"],
      ["Quick Ride", "https://quickride.in/", "India"],
      ["BlaBlaCar India", "https://blablacar.in/", "India"],
      ["Namma Auto", "https://nammaauto.co.in/", "India"],
      ["Odisha Yatri", "https://odishayatri.in/", "India"],
      ["Shoffr", "https://shoffr.in/", "India"],
      ["Everest Fleet", "https://everestfleet.com/", "India"],
      ["DriveU", "https://driveu.in/", "India"],
      ["ECO Mobility", "https://ecosmobility.com/", "India"],
    ],
  },
  {
    id: "usa-canada",
    label: "USA & Canada",
    seeds: [
      ["Lyft", "https://lyft.com/", "USA"],
      ["Curb", "https://gocurb.com/", "USA"],
      ["zTrip", "https://ztrip.com/", "USA"],
      ["Arro", "https://ridearro.com/", "USA"],
      ["Empower", "https://driveempower.com/", "USA"],
      ["Alto", "https://ridealto.com/", "USA"],
      ["Wingz", "https://wingz.me/", "USA"],
      ["Wridz", "https://wridz.com/", "USA"],
      ["Eva", "https://eva.coop/", "USA"],
      ["Beck Taxi", "https://becktaxi.com/", "Canada"],
      ["Yellow Cab Vancouver", "https://yellowcabonline.com/", "Canada"],
      ["Diamond Taxi", "https://diamondtaxi.ca/", "Canada"],
      ["Greater Toronto Airport Authority Taxi Services", "https://torontopearson.com/", "Canada"],
      ["RideYellow", "https://rideyellow.com/", "USA"],
      ["Flywheel", "https://flywheel.com/", "USA"],
      ["Rideshare by VIA", "https://ridewithvia.com/", "USA"],
    ],
  },
  {
    id: "uk-europe",
    label: "UK & Europe",
    seeds: [
      ["Addison Lee", "https://addisonlee.com/", "UK"],
      ["Gett", "https://gett.com/", "UK"],
      ["Minicabit", "https://minicabit.com/", "UK"],
      ["ComCab", "https://comcab.co.uk/", "UK"],
      ["G7 Taxi", "https://g7.fr/", "France"],
      ["Heetch", "https://heetch.com/", "France"],
      ["LeCab", "https://lecab.fr/", "France"],
      ["Taxi.eu", "https://taxi.eu/"],
      ["Taxi Deutschland", "https://taxi-deutschland.net/", "Germany"],
      ["PideTaxi", "https://pidetaxi.es/", "Spain"],
      ["Radio Taxi Lisboa", "https://retalis.pt/", "Portugal"],
      ["TaxiClick", "https://taxiclick.com/"],
      ["itTaxi", "https://ittaxi.it/", "Italy"],
      ["appTaxi", "https://apptaxi.it/", "Italy"],
      ["WeTaxi", "https://wetaxi.it/", "Italy"],
      ["TCA Amsterdam", "https://tcataxi.nl/", "Netherlands"],
      ["Staxi", "https://staxi.nl/", "Netherlands"],
      ["Taxis Verts", "https://taxisverts.be/", "Belgium"],
      ["Taxis Bleus", "https://taxisbleus.be/", "Belgium"],
      ["Webtaxi", "https://webtaxi.lu/", "Luxembourg"],
      ["Taxi Stockholm", "https://taxistockholm.se/", "Sweden"],
      ["Sverigetaxi", "https://sverigetaxi.se/", "Sweden"],
      ["Cabonline", "https://cabonline.com/", "Sweden"],
      ["Oslo Taxi", "https://oslotaxi.no/", "Norway"],
      ["Norgestaxi", "https://norgestaxi.no/", "Norway"],
      ["02 Taxi", "https://02taksi.fi/", "Finland"],
      ["Taksi Helsinki", "https://taksihelsinki.fi/", "Finland"],
      ["iTaxi Poland", "https://itaxi.pl/", "Poland"],
      ["Liftago", "https://liftago.com/", "Czechia"],
      ["Yandex Go", "https://go.yandex/"],
      ["Uklon", "https://uklon.com.ua/", "Ukraine"],
      ["OnTaxi", "https://ontaxi.com.ua/", "Ukraine"],
      ["Taxsee", "https://taxsee.pro/"],
      ["Hopp", "https://hopp.bike/"],
    ],
  },
  {
    id: "middle-east",
    label: "Middle East",
    seeds: [
      ["Jeeny", "https://jeeny.me/", "Saudi Arabia"],
      ["Kaiian", "https://kaiian.com/", "Saudi Arabia"],
      ["Hala Taxi", "https://halaride.com/", "UAE"],
      ["S'hail", "https://rta.ae/", "UAE"],
      ["Dubai Taxi Company", "https://dubaitaxi.ae/", "UAE"],
      ["Abu Dhabi Taxi", "https://admobility.gov.ae/", "UAE"],
      ["Karwa", "https://mowasalat.com/", "Qatar"],
      ["Otaxi", "https://otaxi.om/", "Oman"],
      ["BiTaksi", "https://bitaksi.com/", "Turkey"],
      ["AtoB", "https://atobtransfer.com/"],
    ],
  },
  {
    id: "east-southeast-asia",
    label: "East & Southeast Asia",
    seeds: [
      ["Amap / Gaode", "https://amap.com/", "China"],
      ["CaoCao Mobility", "https://caocaokeji.cn/", "China"],
      ["T3 Mobility", "https://t3go.cn/", "China"],
      ["HelloRide", "https://hellobike.com/", "China"],
      ["Meituan Taxi", "https://meituan.com/", "China"],
      ["55688 Taiwan Taxi", "https://55688.com.tw/", "Taiwan"],
      ["Yoxi", "https://yoxi.app/", "Taiwan"],
      ["FindTaxi", "https://findtaxi.io/", "Taiwan"],
      ["GO Taxi Japan", "https://go.goinc.jp/", "Japan"],
      ["DiDi Japan", "https://didimobility.co.jp/", "Japan"],
      ["Kakao T", "https://kakaomobility.com/", "South Korea"],
      ["K.Ride", "https://kride.kakaomobility.com/", "South Korea"],
      ["TADA Korea", "https://tadatada.com/", "South Korea"],
      ["TADA Singapore", "https://tada.global/", "Singapore"],
      ["Ryde", "https://rydesharing.com/", "Singapore"],
      ["ComfortDelGro Zig", "https://zig.live/", "Singapore"],
      ["AirAsia Ride", "https://airasia.com/"],
      ["MyCar Malaysia", "https://mycarasia.com/", "Malaysia"],
      ["Bluebird Taxi", "https://bluebirdgroup.com/", "Indonesia"],
      ["MuvMi", "https://muvmi.co/", "Thailand"],
      ["Be Group", "https://be.com.vn/", "Vietnam"],
      ["Xanh SM", "https://greensm.com/", "Vietnam"],
      ["Mai Linh Taxi", "https://mailinh.vn/", "Vietnam"],
      ["Vinasun Taxi", "https://vinasun.vn/", "Vietnam"],
      ["PassApp Cambodia", "https://passapptaxis.com/", "Cambodia"],
      ["Angkas", "https://angkas.com/", "Philippines"],
      ["JoyRide", "https://joyride.com.ph/", "Philippines"],
      ["Move It", "https://moveit.com.ph/", "Philippines"],
      ["Pathao", "https://pathao.com/", "Bangladesh"],
      ["Bykea", "https://bykea.com/", "Pakistan"],
    ],
  },
  {
    id: "latin-america",
    label: "Latin America",
    seeds: [
      ["99", "https://99app.com/", "Brazil"],
      ["Wappa", "https://wappa.com.br/", "Brazil"],
      ["Garupa", "https://garupa.co/", "Colombia"],
      ["Urbano Norte", "https://urbanonorte.com.br/", "Brazil"],
      ["Picap", "https://picap.app/"],
    ],
  },
  {
    id: "africa",
    label: "Africa",
    seeds: [
      ["ZayRide", "https://zayride.com/", "Ethiopia"],
      ["Little", "https://little.africa/", "Kenya"],
      ["Faras", "https://faras.com/"],
      ["SafeBoda", "https://safeboda.com/", "Uganda"],
      ["LagRide", "https://lagride.ng/", "Nigeria"],
      ["Shuttlers", "https://shuttlers.co/", "Nigeria"],
      ["Gozem", "https://gozem.co/"],
      ["Yassir", "https://yassir.com/", "Algeria"],
    ],
  },
  {
    id: "oceania",
    label: "Australia & New Zealand",
    seeds: [
      ["Shebah", "https://shebah.com.au/", "Australia"],
      ["13cabs", "https://13cabs.com.au/", "Australia"],
      ["Silver Top Taxi", "https://silvertop.com.au/", "Australia"],
      ["Rydo", "https://rydo.com.au/", "Australia"],
      ["Black & White Cabs", "https://blackandwhitecabs.com.au/", "Australia"],
      ["Swan Taxis", "https://swantaxis.com.au/", "Australia"],
      ["GM Cabs", "https://gmcabs.com.au/", "Australia"],
      ["Corporate Cabs", "https://corporatecabs.com.au/", "Australia"],
      ["Hughes", "https://hughes.com.au/", "Australia"],
      ["Maxi Taxi", "https://maxitaxi.com.au/", "Australia"],
      ["YourRide", "https://yourride.nz/", "New Zealand"],
      ["Blue Bubble Taxi", "https://bluebubbletaxi.co.nz/", "New Zealand"],
      ["Corporate Cabs NZ", "https://corporatecabs.co.nz/", "New Zealand"],
      ["Green Cabs", "https://greencabs.co.nz/", "New Zealand"],
      ["Auckland Co-op Taxis", "https://cooptaxi.co.nz/", "New Zealand"],
    ],
  },
];

/** Domains already listed on /cars as car-rental cards — the directory never repeats them. */
const pageDomains = new Set(
  CAR_RENTALS.filter((provider) => provider.url).map((provider) =>
    new URL(provider.url as string).hostname.toLowerCase().replace(/^www\./, ""),
  ),
);

export function buildCabRegions(): DirectoryRegion[] {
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

export const CAB_SITE_REGIONS: DirectoryRegion[] = buildCabRegions();

export const CAB_SITE_COUNT = CAB_SITE_REGIONS.reduce(
  (total, region) => total + region.sites.length,
  0,
);

/** Regions with only the sites whose name, country or region matches the query. */
export function filterCabSiteRegions(query: string): DirectoryRegion[] {
  return filterDirectoryRegions(CAB_SITE_REGIONS, query);
}
