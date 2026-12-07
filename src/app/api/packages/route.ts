import { NextResponse } from "next/server";
import { CATEGORIES, PACKAGES } from "@/data/fixtures";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const region = searchParams.get("region");
  const query = searchParams.get("q")?.trim().toLowerCase();

  let packages = [...PACKAGES];

  if (category && category !== "all") {
    packages = packages.filter((pkg) => pkg.categories.includes(category));
  }

  if (region === "India" || region === "World") {
    packages = packages.filter((pkg) => pkg.region === region);
  }

  if (query) {
    packages = packages.filter((pkg) => {
      const categoryNames = pkg.categories
        .map((slug) => CATEGORIES.find((cat) => cat.slug === slug)?.name ?? "")
        .join(" ");
      return `${pkg.title} ${pkg.destination} ${pkg.startCity} ${pkg.summary} ${categoryNames}`
        .toLowerCase()
        .includes(query);
    });
  }

  return NextResponse.json({
    packages,
    total: packages.length,
    catalogueSize: PACKAGES.length,
  });
}
