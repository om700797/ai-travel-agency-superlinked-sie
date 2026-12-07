import type { Metadata } from "next";
import Link from "next/link";
import { PACKAGES } from "@/data/fixtures";
import { PackagesBrowser } from "@/components/PackagesBrowser";
import { PackagesDirectory } from "@/components/PackagesDirectory";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = {
  title: "Packages",
  description:
    "Browse India and world travel packages by traveller type — Chardham, honeymoon, family, solo, adventure, group, students and Dubai job moves.",
};

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; region?: string }>;
}) {
  const params = await searchParams;

  return (
    <>
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>Packages</span>
          </nav>
          <p className="eyebrow" style={{ marginTop: "var(--s-4)" }}>
            Full catalogue
          </p>
          <h1>India and the world, one desk.</h1>
          <p className="lede">
            {PACKAGES.length} routes across 12 traveller types. Filter by destination, traveller type and trip style — what each package includes is listed on its page.
          </p>
        </div>
      </section>

      <div className="shell">
        <PackagesBrowser
          initialCategory={params.category}
          initialQuery={params.q}
          initialRegion={params.region}
        />
      </div>

      <section className="shell">
        <PackagesDirectory />
      </section>
    </>
  );
}
