import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PACKAGES } from "@/data/fixtures";
import { BookingForm } from "@/components/BookingForm";
import { Icon } from "@/components/Icon";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pkg = PACKAGES.find((item) => item.slug === slug);
  return { title: pkg ? `Book ${pkg.title}` : "Booking" };
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const pkg = PACKAGES.find((item) => item.slug === slug);
  if (!pkg) notFound();

  return (
    <>
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/packages">Packages</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <Link href={`/packages/${pkg.slug}`}>{pkg.title}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>Booking request</span>
          </nav>
          <p className="eyebrow" style={{ marginTop: "var(--s-4)" }}>
            One request, no payment
          </p>
          <h1>Book {pkg.title}</h1>
          <p className="lede">
            Tell us who&apos;s going and which legs you need. The request is saved with dates and traveller count; no payment is taken on this site.
          </p>
        </div>
      </section>

      <div className="shell">
        <BookingForm pkg={pkg} />
      </div>
    </>
  );
}
