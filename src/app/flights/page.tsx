import type { Metadata } from "next";
import { ProviderListing, type ProviderPageData } from "@/components/ProviderListing";
import { FlightDirectory } from "@/components/FlightDirectory";
import { AIRLINES_DOMESTIC, AIRLINES_INTERNATIONAL } from "@/data/providers";

const data: ProviderPageData = {
  eyebrow: "Flights · airline list",
  title: "Airlines",
  lede: "Domestic full-service, low-cost and international carriers that run on our itineraries. Live fares are added as soon as the provider connection is on.",
  groups: [
    {
      heading: "Domestic airlines",
      entries: AIRLINES_DOMESTIC.map((p) => ({ name: p.name, note: p.note, href: p.url })),
    },
    {
      heading: "International airlines",
      entries: AIRLINES_INTERNATIONAL.map((p) => ({ name: p.name, note: p.note, href: p.url })),
    },
  ],
  related: [
    { href: "/hotels", label: "Hotels" },
    { href: "/buses", label: "Buses" },
    { href: "/cars", label: "Cars" },
    { href: "/bike-ride", label: "Bike/Ride" },
    { href: "/packages", label: "Packages" },
    { href: "/documents", label: "Documents" },
  ],
};

export const metadata: Metadata = {
  title: "Flight providers",
  description: "Domestic and international airlines on our India and world itineraries.",
};

export default function FlightsPage() {
  return (
    <ProviderListing
      data={data}
      afterGroupsLabel="Flight directory"
      afterGroups={<FlightDirectory />}
    />
  );
}
