import { describe, expect, it } from "vitest";
import { SERVICE_GROUPS, COUNTRY_ORDER } from "@/data/services";

describe("services directory", () => {
  it("covers the five service sections in order", () => {
    expect(SERVICE_GROUPS.map((group) => group.key)).toEqual([
      "cab",
      "train",
      "bus",
      "hotels",
      "flights",
    ]);
  });

  it("links only to https official sites", () => {
    for (const group of SERVICE_GROUPS) {
      for (const country of group.countries) {
        expect(country.links.length).toBeGreaterThan(0);
        for (const link of country.links) {
          expect(link.name.length).toBeGreaterThan(0);
          expect(link.url.startsWith("https://")).toBe(true);
          expect(new URL(link.url).protocol).toBe("https:");
        }
      }
    }
  });

  it("uses only the listed countries and never repeats a link inside a country", () => {
    for (const group of SERVICE_GROUPS) {
      const countries = group.countries.map((country) => country.country);
      expect(new Set(countries).size).toBe(countries.length);
      for (const country of countries) {
        expect(COUNTRY_ORDER).toContain(country);
      }
      for (const country of group.countries) {
        const urls = country.links.map((link) => link.url);
        expect(new Set(urls).size).toBe(urls.length);
      }
    }
  });

  it("keeps the India cab, train, bus, hotel and flight operators", () => {
    const india = (key: string) =>
      SERVICE_GROUPS.find((group) => group.key === key)
        ?.countries.find((country) => country.country === "India")
        ?.links.map((link) => link.name) ?? [];

    expect(india("cab")).toEqual(["Ola", "Uber", "Rapido", "Meru"]);
    expect(india("train")).toEqual(["IRCTC", "Indian Railways Enquiry (NTES)"]);
    expect(india("bus")).toEqual([
      "redBus",
      "AbhiBus",
      "Paytm Bus",
      "MakeMyTrip Bus",
      "Goibibo Bus",
      "Yatra Bus",
      "ixigo Bus",
      "Zingbus",
      "IntrCity SmartBus",
      "UPSRTC",
      "RSRTC",
      "KSRTC Kerala",
    ]);
    expect(india("hotels")).toEqual(["Booking.com", "MakeMyTrip", "OYO", "Agoda"]);
    expect(india("flights")).toEqual(["Air India", "IndiGo", "Akasa Air", "SpiceJet"]);
  });

  it("uses the verified bus platform urls in the bus section", () => {
    const bus = SERVICE_GROUPS.find((group) => group.key === "bus");
    const country = (name: string) =>
      bus?.countries.find((c) => c.country === name)?.links ?? [];
    const find = (countryName: string, linkName: string) =>
      country(countryName).find((link) => link.name === linkName)?.url;

    expect(find("India", "redBus")).toBe("https://www.redbus.in/bus-tickets");
    expect(find("India", "AbhiBus")).toBe("https://www.abhibus.com/");
    expect(find("India", "Paytm Bus")).toBe("https://tickets.paytm.com/bus/");
    expect(find("India", "MakeMyTrip Bus")).toBe(
      "https://www.makemytrip.com/bus-tickets/",
    );
    expect(find("India", "Goibibo Bus")).toBe("https://www.goibibo.com/bus/");
    expect(find("India", "Yatra Bus")).toBe("https://www.yatra.com/bus-booking");
    expect(find("India", "ixigo Bus")).toBe("https://www.ixigo.com/buses");
    expect(find("India", "Zingbus")).toBe("https://www.zingbus.com/");
    expect(find("India", "IntrCity SmartBus")).toBe(
      "https://www.intrcity.com/bus-tickets",
    );
    expect(find("UK", "FlixBus")).toBe("https://www.flixbus.com/");
    expect(find("UK", "Busbud")).toBe("https://www.busbud.com/en");
    expect(find("USA", "FlixBus")).toBe("https://www.flixbus.com/");
    expect(find("USA", "Busbud")).toBe("https://www.busbud.com/en");
  });
});
