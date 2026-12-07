import type { Metadata } from "next";
import { CabsDirectory } from "@/components/CabsDirectory";
import { ProviderListing, type ProviderPageData } from "@/components/ProviderListing";
import { CAR_RENTALS } from "@/data/providers";

const data: ProviderPageData = {
  eyebrow: "Cars · provider directory",
  title: "Cab and car rental providers",
  lede: "Chauffeur-driven cabs for journey legs and self-drive rentals for city trips. Live booking is added as soon as the provider connection is on.",
  groups: [
    {
      heading: "Cab and self-drive providers",
      entries: CAR_RENTALS.map((p) => ({ name: p.name, note: p.note, href: p.url })),
    },
  ],
  related: [
    { href: "/bike-ride", label: "Bike/Ride" },
    { href: "/buses", label: "Buses" },
    { href: "/flights", label: "Flights" },
    { href: "/hotels", label: "Hotels" },
    { href: "/packages", label: "Packages" },
    { href: "/documents", label: "Documents" },
  ],
};

export const metadata: Metadata = {
  title: "Cab and car rental providers",
  description: "Cab and self-drive providers for journeys and city travel.",
};

export default function CarsPage() {
  return (
    <ProviderListing
      data={data}
      afterGroupsLabel="Cab directory"
      afterGroups={<CabsDirectory />}
    />
  );
}
