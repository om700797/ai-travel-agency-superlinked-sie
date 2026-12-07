export type Provider = {
  name: string;
  url?: string;
  note?: string;
};

/**
 * Single source of truth for provider URLs. Pages (/buses, /flights, /cars,
 * /bike-ride) and the services drawer both read these values.
 */
export const PROVIDER_URLS = {
  ola: "https://www.olacabs.com/",
  uber: "https://www.uber.com/",
  airIndia: "https://www.airindia.com/",
  indigo: "https://www.goindigo.in/",
  spicejet: "https://www.spicejet.com/",
  akasaAir: "https://www.akasaair.com/",
  airIndiaExpress: "https://www.airindiaexpress.com/",
  emirates: "https://www.emirates.com/",
  singaporeAirlines: "https://www.singaporeair.com/",
  thaiAirways: "https://www.thaiairways.com/",
  qatarAirways: "https://www.qatarairways.com/",
  etihad: "https://www.etihad.com/",
  malaysiaAirlines: "https://www.malaysiaairlines.com/",
  kalpanaRaj: "https://www.rajkalpanatravels.com/",
  vrl: "https://www.vrlbus.in/",
  srs: "https://www.srsbooking.com/",
  kpn: "https://www.kpntravels.in/",
  neeta: "https://neetabus.in/",
  orange: "https://orangetravels.in/",
  kallada: "https://www.kalladatravels.com/",
  parveen: "https://www.parveentravels.com/",
  utc: "https://utconline.uk.gov.in/",
  hrtc: "https://www.hrtchp.com/",
  upsrtc: "https://uptransport.upsdc.gov.in/",
  rsrtc: "https://www.rsrtconline.rajasthan.gov.in/",
  savaari: "https://www.savaari.com",
  zoomcar: "https://www.zoomcar.com",
  revv: "https://www.revv.co.in",
  redbus: "https://www.redbus.in/bus-tickets",
  abhibus: "https://www.abhibus.com/",
  paytmBus: "https://tickets.paytm.com/bus/",
  makemytripBus: "https://www.makemytrip.com/bus-tickets/",
  goibiboBus: "https://www.goibibo.com/bus/",
  yatraBus: "https://www.yatra.com/bus-booking",
  ixigoBus: "https://www.ixigo.com/buses",
  zingbus: "https://www.zingbus.com/",
  intrcity: "https://www.intrcity.com/bus-tickets",
  flixbus: "https://www.flixbus.com/",
  busbud: "https://www.busbud.com/en",
} as const;

export const RIDE_HAILING: Provider[] = [
  { name: "Ola", note: "Bike and cab rides", url: PROVIDER_URLS.ola },
  { name: "Uber", note: "Bike, auto and cab rides", url: PROVIDER_URLS.uber },
];

export const CAR_RENTALS: Provider[] = [
  { name: "Savaari", note: "Chauffeur-driven outstation cabs", url: PROVIDER_URLS.savaari },
  { name: "Zoomcar", note: "Self-drive car rentals", url: PROVIDER_URLS.zoomcar },
  { name: "Revv", note: "Self-drive car rentals", url: PROVIDER_URLS.revv },
];

export const BUS_PRIVATE_OPERATORS: Provider[] = [
  { name: "Kalpana Raj", url: PROVIDER_URLS.kalpanaRaj },
  { name: "Kalpana Chawla" },
  { name: "India Worldwide" },
  { name: "VRL Travels", url: PROVIDER_URLS.vrl },
  { name: "SRS Travels", url: PROVIDER_URLS.srs },
  { name: "KPN Travels", url: PROVIDER_URLS.kpn },
  { name: "Neeta Tours", url: PROVIDER_URLS.neeta },
  { name: "Orange Travels", url: PROVIDER_URLS.orange },
  { name: "Kallada Travels", url: PROVIDER_URLS.kallada },
  { name: "Parveen Travels", url: PROVIDER_URLS.parveen },
];

export const BUS_STATE_TRANSPORT: Provider[] = [
  {
    name: "UPSRTC",
    note: "Uttar Pradesh State Road Transport Corporation",
    url: PROVIDER_URLS.upsrtc,
  },
  {
    name: "RSRTC",
    note: "Rajasthan State Road Transport Corporation",
    url: PROVIDER_URLS.rsrtc,
  },
  { name: "UTC", note: "Uttarakhand Transport Corporation", url: PROVIDER_URLS.utc },
  { name: "HRTC", note: "Himachal Road Transport Corporation", url: PROVIDER_URLS.hrtc },
];

/**
 * Bus booking platforms that sell tickets on their own sites. We only link out
 * to them; nothing is booked here.
 */
export const BUS_PLATFORMS_INDIA: Provider[] = [
  { name: "redBus", url: PROVIDER_URLS.redbus },
  { name: "AbhiBus", url: PROVIDER_URLS.abhibus },
  { name: "Paytm Bus", url: PROVIDER_URLS.paytmBus },
  { name: "MakeMyTrip Bus", url: PROVIDER_URLS.makemytripBus },
  { name: "Goibibo Bus", url: PROVIDER_URLS.goibiboBus },
  { name: "Yatra Bus", url: PROVIDER_URLS.yatraBus },
  { name: "ixigo Bus", url: PROVIDER_URLS.ixigoBus },
  { name: "Zingbus", url: PROVIDER_URLS.zingbus },
  { name: "IntrCity SmartBus", url: PROVIDER_URLS.intrcity },
];

export const BUS_PLATFORMS_INTERNATIONAL: Provider[] = [
  { name: "FlixBus", url: PROVIDER_URLS.flixbus },
  { name: "Busbud", url: PROVIDER_URLS.busbud },
];

export const AIRLINES_DOMESTIC: Provider[] = [
  { name: "Air India", url: PROVIDER_URLS.airIndia },
  { name: "IndiGo", url: PROVIDER_URLS.indigo },
  { name: "SpiceJet", url: PROVIDER_URLS.spicejet },
  { name: "Akasa Air", url: PROVIDER_URLS.akasaAir },
  { name: "Air India Express", url: PROVIDER_URLS.airIndiaExpress },
];

export const AIRLINES_INTERNATIONAL: Provider[] = [
  { name: "Emirates", url: PROVIDER_URLS.emirates },
  { name: "Singapore Airlines", url: PROVIDER_URLS.singaporeAirlines },
  { name: "Thai Airways", url: PROVIDER_URLS.thaiAirways },
  { name: "Qatar Airways", url: PROVIDER_URLS.qatarAirways },
  { name: "Etihad Airways", url: PROVIDER_URLS.etihad },
  { name: "Malaysia Airlines", url: PROVIDER_URLS.malaysiaAirlines },
];
