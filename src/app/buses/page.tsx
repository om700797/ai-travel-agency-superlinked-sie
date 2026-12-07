import type { Metadata } from "next";
import { ProviderListing, type ProviderPageData } from "@/components/ProviderListing";
import { MoreBusSites } from "@/components/MoreBusSites";
import {
  BUS_PLATFORMS_INDIA,
  BUS_PLATFORMS_INTERNATIONAL,
  BUS_PRIVATE_OPERATORS,
  BUS_STATE_TRANSPORT,
} from "@/data/providers";

const toEntries = (providers: { name: string; note?: string; url?: string }[]) =>
  providers.map((p) => ({
    name: p.name,
    note: p.note,
    href: p.url,
    unverified: !p.url,
  }));

const data: ProviderPageData = {
  eyebrow: "Buses · operator list",
  title: "Bus operators",
  lede: "Private Volvo and sleeper operators along with state transport corporations — from hill routes to long-haul corridors, as used in our packages.",
  groups: [
    {
      heading: "Private operators",
      entries: toEntries(BUS_PRIVATE_OPERATORS),
    },
    {
      heading: "State transport",
      entries: BUS_STATE_TRANSPORT.map((p) => ({ name: p.name, note: p.note, href: p.url })),
    },
    {
      heading: "Bus booking platforms",
      note: "These sites are not with us; they take bookings on their own sites. We only provide the link.",
      subgroups: [
        { heading: "India", entries: toEntries(BUS_PLATFORMS_INDIA) },
        { heading: "International", entries: toEntries(BUS_PLATFORMS_INTERNATIONAL) },
      ],
    },
  ],
  related: [
    { href: "/flights", label: "Flights" },
    { href: "/cars", label: "Cars" },
    { href: "/bike-ride", label: "Bike/Ride" },
    { href: "/hotels", label: "Hotels" },
    { href: "/packages", label: "Packages" },
    { href: "/documents", label: "Documents" },
  ],
};

export const metadata: Metadata = {
  title: "Bus operators",
  description: "Private and state bus operators on our India routes.",
};

export default function BusesPage() {
  return <ProviderListing data={data} afterGroups={<MoreBusSites />} />;
}
