import type { Metadata } from "next";
import { ProviderListing, type ProviderPageData } from "@/components/ProviderListing";
import { RIDE_HAILING } from "@/data/providers";

const data: ProviderPageData = {
  eyebrow: "Bike & ride · provider directory",
  title: "Bike taxi and ride hailing",
  lede: "For city hops and last-mile legs we send you straight to the official ride-hailing apps. We do not resell their rides.",
  groups: [
    {
      heading: "Ride hailing (official links)",
      entries: RIDE_HAILING.map((p) => ({ name: p.name, note: p.note, href: p.url })),
    },
  ],
  related: [
    { href: "/cars", label: "Cars" },
    { href: "/buses", label: "Buses" },
    { href: "/flights", label: "Flights" },
    { href: "/hotels", label: "Hotels" },
    { href: "/packages", label: "Packages" },
    { href: "/documents", label: "Documents" },
  ],
};

export const metadata: Metadata = {
  title: "Bike and ride providers",
  description: "Official ride-hailing links for city hops and last-mile legs.",
};

export default function BikeRidePage() {
  return <ProviderListing data={data} />;
}
