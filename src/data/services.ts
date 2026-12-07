import { BUS_PLATFORMS_INDIA, BUS_PLATFORMS_INTERNATIONAL, PROVIDER_URLS } from "@/data/providers";

export type ServiceKey = "cab" | "train" | "bus" | "hotels" | "flights";

export type ServiceLink = {
  name: string;
  url: string;
};

export type ServiceCountry = {
  country: string;
  links: ServiceLink[];
};

export type ServiceGroup = {
  key: ServiceKey;
  label: string;
  note: string;
  icon: "car" | "train" | "bus" | "bed" | "plane";
  countries: ServiceCountry[];
};

const platformLinks = (providers: { name: string; url?: string }[]): ServiceLink[] =>
  providers.flatMap((p) => (p.url ? [{ name: p.name, url: p.url }] : []));

export const COUNTRY_ORDER = [
  "India",
  "UAE",
  "Thailand",
  "Singapore",
  "UK",
  "USA",
  "Indonesia",
] as const;

export const SERVICE_GROUPS: ServiceGroup[] = [
  {
    key: "cab",
    label: "Cab & bike",
    note: "Official booking sites of cab, taxi and bike-taxi operators.",
    icon: "car",
    countries: [
      {
        country: "India",
        links: [
          { name: "Ola", url: PROVIDER_URLS.ola },
          { name: "Uber", url: "https://www.uber.com/in/en/" },
          { name: "Rapido", url: "https://www.rapido.bike" },
          { name: "Meru", url: "https://www.merucabs.com" },
        ],
      },
      {
        country: "UAE",
        links: [
          { name: "Careem", url: "https://www.careem.com" },
          { name: "Uber", url: "https://www.uber.com/ae/en/" },
        ],
      },
      {
        country: "Thailand",
        links: [
          { name: "Grab", url: "https://www.grab.com/th/" },
          { name: "Bolt", url: "https://bolt.eu" },
        ],
      },
      {
        country: "Singapore",
        links: [{ name: "Grab", url: "https://www.grab.com/sg/" }],
      },
      {
        country: "UK",
        links: [
          { name: "Uber", url: "https://www.uber.com/gb/en/" },
          { name: "Bolt", url: "https://bolt.eu" },
        ],
      },
      {
        country: "USA",
        links: [
          { name: "Uber", url: "https://www.uber.com/us/en/" },
          { name: "Lyft", url: "https://www.lyft.com" },
        ],
      },
      {
        country: "Indonesia",
        links: [
          { name: "Gojek", url: "https://www.gojek.com" },
          { name: "Grab", url: "https://www.grab.com/id/" },
        ],
      },
    ],
  },
  {
    key: "train",
    label: "Train",
    note: "Official railway booking and enquiry sites.",
    icon: "train",
    countries: [
      {
        country: "India",
        links: [
          { name: "IRCTC", url: "https://www.irctc.co.in" },
          {
            name: "Indian Railways Enquiry (NTES)",
            url: "https://enquiry.indianrail.gov.in",
          },
        ],
      },
      {
        country: "Thailand",
        links: [
          { name: "State Railway of Thailand", url: "https://www.railway.co.th" },
        ],
      },
      {
        country: "Singapore",
        links: [{ name: "SMRT", url: "https://www.smrt.com.sg" }],
      },
      {
        country: "UK",
        links: [{ name: "National Rail", url: "https://www.nationalrail.co.uk" }],
      },
      {
        country: "USA",
        links: [{ name: "Amtrak", url: "https://www.amtrak.com" }],
      },
      {
        country: "Indonesia",
        links: [{ name: "KAI", url: "https://www.kai.id" }],
      },
    ],
  },
  {
    key: "bus",
    label: "Bus",
    note: "Official intercity bus operator and ticketing sites.",
    icon: "bus",
    countries: [
      {
        country: "India",
        links: [
          ...platformLinks(BUS_PLATFORMS_INDIA),
          { name: "UPSRTC", url: PROVIDER_URLS.upsrtc },
          { name: "RSRTC", url: PROVIDER_URLS.rsrtc },
          {
            name: "KSRTC Kerala",
            url: "https://onlineksrtcswift.com",
          },
        ],
      },
      {
        country: "UK",
        links: [
          { name: "National Express", url: "https://www.nationalexpress.com" },
          ...platformLinks(BUS_PLATFORMS_INTERNATIONAL),
        ],
      },
      {
        country: "USA",
        links: [
          { name: "Greyhound", url: "https://www.greyhound.com" },
          ...platformLinks(BUS_PLATFORMS_INTERNATIONAL),
        ],
      },
    ],
  },
  {
    key: "hotels",
    label: "Hotels",
    note: "Official hotel search and booking sites.",
    icon: "bed",
    countries: [
      {
        country: "India",
        links: [
          { name: "Booking.com", url: "https://www.booking.com" },
          { name: "MakeMyTrip", url: "https://www.makemytrip.com/hotels/" },
          { name: "OYO", url: "https://www.oyorooms.com" },
          { name: "Agoda", url: "https://www.agoda.com" },
        ],
      },
      {
        country: "UAE",
        links: [{ name: "Booking.com", url: "https://www.booking.com" }],
      },
      {
        country: "Thailand",
        links: [{ name: "Agoda", url: "https://www.agoda.com" }],
      },
    ],
  },
  {
    key: "flights",
    label: "Flights",
    note: "Official airline booking sites.",
    icon: "plane",
    countries: [
      {
        country: "India",
        links: [
          { name: "Air India", url: PROVIDER_URLS.airIndia },
          { name: "IndiGo", url: PROVIDER_URLS.indigo },
          { name: "Akasa Air", url: PROVIDER_URLS.akasaAir },
          { name: "SpiceJet", url: PROVIDER_URLS.spicejet },
        ],
      },
      {
        country: "UAE",
        links: [{ name: "Emirates", url: PROVIDER_URLS.emirates }],
      },
      {
        country: "Singapore",
        links: [
          {
            name: "Singapore Airlines",
            url: PROVIDER_URLS.singaporeAirlines,
          },
        ],
      },
    ],
  },
];
