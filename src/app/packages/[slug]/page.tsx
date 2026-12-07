import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, PACKAGES } from "@/data/fixtures";
import { AI_PHOTO_CREDIT, isPhotoSet } from "@/data/photoSets";
import { PhotoImage } from "@/components/PhotoImage";
import { Icon } from "@/components/Icon";
import ItineraryDays from "@/components/ItineraryDays";
import { PackageCard } from "@/components/PackageCard";
import { getT } from "@/i18n/server";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pkg = PACKAGES.find((item) => item.slug === slug);
  if (!pkg) return { title: "Package not found" };
  return {
    title: pkg.title,
    description: pkg.summary,
  };
}

export default async function PackageDetailPage({ params }: Props) {
  const { slug } = await params;
  const pkg = PACKAGES.find((item) => item.slug === slug);
  if (!pkg) notFound();

  const { t } = await getT();

  const categoryNames = pkg.categories
    .map((categorySlug) => CATEGORIES.find((category) => category.slug === categorySlug)?.name)
    .filter(Boolean)
    .join(" · ");

  const related = PACKAGES.filter(
    (item) =>
      item.slug !== pkg.slug &&
      (item.region === pkg.region || item.categories.some((slugName) => pkg.categories.includes(slugName))),
  ).slice(0, 3);

  const docs =
    pkg.region === "World"
      ? [
          { type: t("pkg.doc.passport"), note: t("pkg.doc.passportNote") },
          { type: t("pkg.doc.visa"), note: t("pkg.doc.visaNote") },
        ]
      : [
          { type: t("pkg.doc.aadhaar"), note: t("pkg.doc.aadhaarNote") },
          { type: t("pkg.doc.pan"), note: t("pkg.doc.panNote") },
        ];

  return (
    <>
      <section className="detail-hero">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("pkg.breadcrumbLabel")}>
            <Link href="/">{t("pkg.breadcrumbHome")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <Link href="/packages">{t("pkg.breadcrumbPackages")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{pkg.title}</span>
          </nav>

          <div className="detail-grid" style={{ marginTop: "var(--s-5)" }}>
            <div>
              <div className="detail-media">
                {pkg.image ? (
                  <PhotoImage
                    src={pkg.image}
                    alt={pkg.imageAlt ?? pkg.title}
                    sizes="(max-width: 900px) 100vw, 66vw"
                    priority
                    focus="50% 55%"
                  />
                ) : null}
                <span className="pkg-region">{pkg.region}</span>
                {isPhotoSet(pkg.image) ? <span className="photo-credit">{AI_PHOTO_CREDIT}</span> : null}
              </div>

              <p className="pkg-kicker" style={{ marginTop: "var(--s-5)" }}>
                {categoryNames} · {pkg.destination}
              </p>
              <h1 className="detail-title">{pkg.title}</h1>
              <p className="detail-lede">{pkg.summary}</p>

              <div className="detail-facts">
                <span className="fact">
                  <Icon name="calendar" size={15} />
                  {t("pkg.nightsDays", { nights: pkg.nights, days: pkg.days })}
                </span>
                <span className="fact">
                  <Icon name="pin" size={15} />
                  {t("pkg.starts", { city: pkg.startCity })}
                </span>
                <span className="fact">
                  <Icon name="plane" size={15} />
                  {t("pkg.datesOnRequest")}
                </span>
              </div>

              <section className="detail-section">
                <h2>{t("pkg.highlights")}</h2>
                <ul className="highlight-list">
                  {pkg.highlights.map((highlight) => (
                    <li key={highlight}>
                      <Icon name="check" size={16} />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="detail-section">
                <h2>{t("pkg.itinerary")}</h2>
                <ItineraryDays days={pkg.itinerary} />
              </section>

              <section className="detail-section">
                <h2>{t("pkg.included")}</h2>
                <ul className="included-list">
                  {pkg.included.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="detail-section">
                <h2>{t("pkg.addons")}</h2>
                <p className="lede" style={{ fontSize: "var(--t-2)" }}>
                  {t("pkg.addonsNote")}
                </p>
                <ul className="included-list">
                  {pkg.addons.map((addon) => (
                    <li key={addon.key}>
                      {t("pkg.addonLine", {
                        name: addon.name,
                        unit: addon.unit,
                      })}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="detail-section">
                <h2>{t("pkg.documents")}</h2>
                <ul className="highlight-list">
                  {docs.map((doc) => (
                    <li key={doc.type}>
                      <Icon name="shield" size={16} />
                      <span>
                        <strong>{doc.type}</strong>
                        <br />
                        <span style={{ color: "var(--muted)", fontSize: "var(--t-1)" }}>{doc.note}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p style={{ marginTop: "var(--s-4)" }}>
                  <Link className="text-link" href="/documents">
                    {t("pkg.vaultLink")}
                    <Icon name="arrow" size={15} />
                  </Link>
                </p>
              </section>
            </div>

            <aside className="book-card" aria-label={t("pkg.priceAside")}>
              <div className="price-row">
                <span className="price price--note">{t("price.note")}</span>
              </div>

              <ul className="book-list">
                <li>
                  <Icon name="calendar" size={16} />
                  {t("pkg.nightsDays", { nights: pkg.nights, days: pkg.days })}
                </li>
                <li>
                  <Icon name="shield" size={16} />
                  {pkg.region === "World" ? t("pkg.needPassportVisa") : t("pkg.permitsAadhaar")}
                </li>
                <li>
                  <Icon name="check" size={16} />
                  {t("pkg.allIncluded")}
                </li>
              </ul>

              <Link className="btn btn--primary" href={`/book/${pkg.slug}`}>
                {t("pkg.request")}
                <Icon name="arrow" size={17} />
              </Link>
              <p className="book-note">{t("pkg.bookNote")}</p>
            </aside>
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="section">
          <div className="shell">
            <div className="section-head">
              <div>
                <p className="eyebrow">{t("pkg.relatedEyebrow")}</p>
                <h2 className="h2">{t("pkg.relatedTitle")}</h2>
              </div>
              <Link className="text-link" href="/packages">
                {t("pkg.allPackages")}
                <Icon name="arrow" size={16} />
              </Link>
            </div>
            <div className="pkg-grid">
              {related.map((item) => (
                <PackageCard pkg={item} key={item.slug} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
