import type { Metadata } from "next";
import { ProviderListing, type ProviderPageData } from "@/components/ProviderListing";
import { TrainsDirectory } from "@/components/TrainsDirectory";
import { SERVICE_GROUPS } from "@/data/services";

const rail = SERVICE_GROUPS.find((group) => group.key === "train");
const indiaRail = rail?.countries.find((country) => country.country === "India")?.links ?? [];

const data: ProviderPageData = {
  eyebrow: "Trains · official sites",
  title: "Trains",
  lede: "IRCTC and the National Train Enquiry System handle Indian Railways tickets and train enquiries. These are their official sites — we link only these two.",
  groups: [
    {
      heading: "Indian Railways",
      entries: indiaRail.map((link) => ({
        name: link.name,
        note:
          link.name === "IRCTC"
            ? "Ticket, reservation and PNR enquiry"
            : "Train time and running information",
        href: link.url,
      })),
    },
  ],
  related: [
    { href: "/buses", label: "Buses" },
    { href: "/flights", label: "Flights" },
    { href: "/cars", label: "Cars" },
    { href: "/hotels", label: "Hotels" },
    { href: "/packages", label: "Packages" },
  ],
};

export const metadata: Metadata = {
  title: "Trains",
  description: "Official IRCTC and Indian Railways enquiry sites.",
};

export default function TrainsPage() {
  return (
    <ProviderListing
      data={data}
      afterGroupsLabel="Train directory"
      afterGroups={<TrainsDirectory />}
    />
  );
}
