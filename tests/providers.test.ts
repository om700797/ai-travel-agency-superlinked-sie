import { describe, expect, it } from "vitest";
import {
  AIRLINES_DOMESTIC,
  AIRLINES_INTERNATIONAL,
  BUS_PLATFORMS_INDIA,
  BUS_PLATFORMS_INTERNATIONAL,
  BUS_PRIVATE_OPERATORS,
  BUS_STATE_TRANSPORT,
  CAR_RENTALS,
  PROVIDER_URLS,
  RIDE_HAILING,
} from "@/data/providers";
import { SERVICE_GROUPS } from "@/data/services";

const ALL = [
  ...RIDE_HAILING,
  ...CAR_RENTALS,
  ...BUS_PRIVATE_OPERATORS,
  ...BUS_STATE_TRANSPORT,
  ...BUS_PLATFORMS_INDIA,
  ...BUS_PLATFORMS_INTERNATIONAL,
  ...AIRLINES_DOMESTIC,
  ...AIRLINES_INTERNATIONAL,
];

describe("provider links", () => {
  it("points Ola at olacabs.com, not ola.com", () => {
    const ola = RIDE_HAILING.find((p) => p.name === "Ola");
    expect(ola?.url).toBe("https://www.olacabs.com/");
    for (const provider of ALL) {
      expect(provider.url ?? "").not.toContain("www.ola.com");
    }
  });

  it("links every provider to an https official site, except the two unverified bus operators", () => {
    const unverified = ALL.filter((p) => !p.url).map((p) => p.name);
    expect(unverified).toEqual(["Kalpana Chawla", "India Worldwide"]);
    for (const provider of ALL) {
      if (!provider.url) continue;
      expect(new URL(provider.url).protocol).toBe("https:");
    }
  });

  it("links Kalpana Raj to rajkalpanatravels.com", () => {
    const kalpana = BUS_PRIVATE_OPERATORS.find((p) => p.name === "Kalpana Raj");
    expect(kalpana?.url).toBe("https://www.rajkalpanatravels.com/");
  });

  it("does not list the retired Vistara brand and keeps Air India", () => {
    expect(AIRLINES_DOMESTIC.some((p) => p.name === "Vistara")).toBe(false);
    const airIndia = AIRLINES_DOMESTIC.find((p) => p.name === "Air India");
    expect(airIndia?.url).toBe(PROVIDER_URLS.airIndia);
  });

  it("uses the verified bus platform urls", () => {
    expect(BUS_PLATFORMS_INDIA.map((p) => [p.name, p.url])).toEqual([
      ["redBus", "https://www.redbus.in/bus-tickets"],
      ["AbhiBus", "https://www.abhibus.com/"],
      ["Paytm Bus", "https://tickets.paytm.com/bus/"],
      ["MakeMyTrip Bus", "https://www.makemytrip.com/bus-tickets/"],
      ["Goibibo Bus", "https://www.goibibo.com/bus/"],
      ["Yatra Bus", "https://www.yatra.com/bus-booking"],
      ["ixigo Bus", "https://www.ixigo.com/buses"],
      ["Zingbus", "https://www.zingbus.com/"],
      ["IntrCity SmartBus", "https://www.intrcity.com/bus-tickets"],
    ]);
    expect(BUS_PLATFORMS_INTERNATIONAL.map((p) => [p.name, p.url])).toEqual([
      ["FlixBus", "https://www.flixbus.com/"],
      ["Busbud", "https://www.busbud.com/en"],
    ]);
  });

  it("keeps the services drawer on the same verified urls", () => {
    const india = (key: string) =>
      SERVICE_GROUPS.find((group) => group.key === key)?.countries.find(
        (country) => country.country === "India",
      )?.links ?? [];

    const find = (list: { name: string; url: string }[], name: string) =>
      list.find((link) => link.name === name)?.url;

    expect(find(india("cab"), "Ola")).toBe(PROVIDER_URLS.ola);
    expect(find(india("bus"), "UPSRTC")).toBe(PROVIDER_URLS.upsrtc);
    expect(find(india("bus"), "RSRTC")).toBe(PROVIDER_URLS.rsrtc);
    expect(find(india("bus"), "redBus")).toBe(PROVIDER_URLS.redbus);
    expect(india("bus").map((link) => link.name)).toEqual(
      BUS_PLATFORMS_INDIA.map((p) => p.name).concat([
        "UPSRTC",
        "RSRTC",
        "KSRTC Kerala",
      ]),
    );
    expect(find(india("flights"), "Air India")).toBe(PROVIDER_URLS.airIndia);
    expect(find(india("flights"), "IndiGo")).toBe(PROVIDER_URLS.indigo);
    expect(find(india("flights"), "Akasa Air")).toBe(PROVIDER_URLS.akasaAir);
    expect(find(india("flights"), "SpiceJet")).toBe(PROVIDER_URLS.spicejet);
  });
});
