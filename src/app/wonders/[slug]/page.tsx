import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { WONDERS, WONDER_NUMERALS, wonderBySlug } from "@/data/wonders";
import { showsWholePhoto } from "@/data/heroAspect";
import { getT } from "@/i18n/server";

type WonderPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return WONDERS.map((wonder) => ({ slug: wonder.slug }));
}

export async function generateMetadata({ params }: WonderPageProps): Promise<Metadata> {
  const { slug } = await params;
  const wonder = wonderBySlug(slug);
  const { t } = await getT();
  if (!wonder) return { title: t("wonders.notFound") };
  return {
    title: `${t(wonder.nameKey)} — ${t(wonder.placeKey)}`,
    description: t("wonders.metaDetail", {
      name: t(wonder.nameKey),
      place: t(wonder.placeKey),
    }),
  };
}

export default async function WonderPage({ params }: WonderPageProps) {
  const { slug } = await params;
  const wonder = wonderBySlug(slug);
  if (!wonder) notFound();

  const { t } = await getT();
  const index = WONDERS.findIndex((entry) => entry.slug === wonder.slug);
  const others = WONDERS.filter((entry) => entry.slug !== wonder.slug).slice(0, 3);
  const whole = showsWholePhoto(wonder.image.src);

  return (
    <div className="wonders-page">
      <section className="wonders-hero">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("wonders.breadcrumb")}>
            <Link href="/">{t("wonders.home")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <Link href="/wonders">{t("header.wonders")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{t(wonder.nameKey)}</span>
          </nav>

          <div className="wonders-hero__grid">
            <div className="wonders-hero__copy">
              <p className="eyebrow">{t(wonder.placeKey)}</p>
              <h1>{t(wonder.nameKey)}</h1>
              {wonder.honorary ? (
                <p className="wonders-tag wonders-tag--hero">{t("wonders.honorary")}</p>
              ) : null}
              <p className="lede">{t(wonder.blurbKey)}</p>
            </div>

            <div className="wonders-hero__media">
              <figure className={`wonders-plate${whole ? " wonders-plate--whole" : ""}`}>
                <Image
                  src={wonder.image.src}
                  alt={t(wonder.image.altKey)}
                  fill
                  priority
                  sizes="(max-width: 900px) 100vw, 40vw"
                  style={{ objectFit: whole ? "contain" : "cover" }}
                />
              </figure>
              <p className="wonders-photo-credit">
                {wonder.image.generated
                  ? t("wonders.photoCreditGenerated")
                  : t("wonders.photoCredit", {
                      photographer: wonder.image.photographer,
                      source: wonder.image.sourceName,
                    })}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="wonders-body">
            <div className="wonders-main">
              <div className="wonders-block">
                <h2>{t("wonders.reach")}</h2>
                <p className="wonders-reach">
                  <Icon name="pin" size={18} />
                  <span>{t(wonder.reachKey)}</span>
                </p>
              </div>

              <div className="wonders-block">
                <h2>{t("wonders.officialLabel")}</h2>
                <a
                  className="wonders-link"
                  href={wonder.link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{t(wonder.link.labelKey)}</span>
                  <Icon name="arrow" size={18} />
                </a>
                <p className="wonders-note">
                  {t("wonders.linkNote")} · {t("wonders.external")}
                </p>
              </div>

              {wonder.destinationSlug ? (
                <Link className="wonders-related" href={`/destinations/${wonder.destinationSlug}`}>
                  <span className="wonders-related__label">{t("wonders.agraGuide")}</span>
                  <span className="wonders-related__note">{t("wonders.agraNote")}</span>
                </Link>
              ) : null}

              <p className="wonders-note wonders-note--disclaimer">{t("wonders.disclaimer")}</p>
            </div>

            <aside className="wonders-side" aria-label={t("wonders.other")}>
              <h2>{t("wonders.other")}</h2>
              <ul className="wonders-side__list">
                {others.map((other) => (
                  <li key={other.slug}>
                    <Link href={`/wonders/${other.slug}`}>
                      <span>{t(other.nameKey)}</span>
                      <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
