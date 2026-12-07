import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DESTINATIONS, frameImage } from "@/data/destinations";
import { AI_PHOTO_CREDIT, isPhotoSet } from "@/data/photoSets";
import { PhotoImage } from "@/components/PhotoImage";
import { getT } from "@/i18n/server";

export const metadata: Metadata = {
  title: "Destinations - India and the world",
  description: "Every destination we plan: Himachal, Uttarakhand Chardham, Rajasthan, Goa, Kerala, Ladakh, Andaman, Thailand, Malaysia, Singapore, Dubai, Bali, Vietnam, Japan, Switzerland, Maldives, Nepal and Bhutan.",
};

export default async function DestinationsPage() {
  const { t } = await getT();
  const regions = [
    {
      key: "India",
      title: t("dest.region.india"),
      note: t("dest.region.indiaNote"),
    },
    {
      key: "World",
      title: t("dest.region.world"),
      note: t("dest.region.worldNote"),
    },
  ] as const;

  return (
    <main className="page destinations-page">
      <header className="page-head">
        <p className="eyebrow">{t("dest.eyebrow", { count: DESTINATIONS.length })}</p>
        <h1>{t("dest.title")}</h1>
        <p className="lede">{t("dest.lede")}</p>
        <div className="page-head__actions">
          <Link className="btn btn--gold" href="/plan">
            {t("dest.planCta")}
          </Link>
          <a className="btn btn--ghost" href="#world">
            {t("dest.jumpWorld")}
          </a>
        </div>
      </header>

      {regions.map((region) => {
        const list = DESTINATIONS.filter((d) => d.region === region.key);
        return (
          <section key={region.key} className="dest-region" id={region.key === "World" ? "world" : "india"}>
            <div className="section-head">
              <p className="eyebrow">{region.note}</p>
              <h2>
                {region.title} <span className="muted">· {list.length}</span>
              </h2>
            </div>
            <div className="dest-grid">
              {list.map((dest) => (
                <Link key={dest.slug} href={`/destinations/${dest.slug}`} className="dest-card">
                  <div className="dest-card__media">
                    <PhotoImage
                      src={frameImage(dest)}
                      alt={`${dest.name}, ${dest.state}`}
                      sizes="(max-width: 700px) 100vw, 33vw"
                      focus={dest.imageFocus ?? "50% 50%"}
                    />
                    <span className="dest-card__region">
                      {dest.region === "India" ? t("dest.region.india") : t("dest.region.world")}
                    </span>
                    {isPhotoSet(frameImage(dest)) ? (
                      <span className="photo-credit">{AI_PHOTO_CREDIT}</span>
                    ) : null}
                  </div>
                  <div className="dest-card__body">
                    <p className="dest-card__state">{dest.state}</p>
                    <h3>{dest.name}</h3>
                    <p className="dest-card__tag">{dest.tagline}</p>
                    <p className="dest-card__meta">
                      {t("dest.card.days", { days: dest.days })} · {dest.bestTime}
                    </p>
                    <span className="dest-card__go">{t("dest.card.open", { name: dest.name })}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <section className="dest-cta">
        <h2>{t("dest.ctaTitle")}</h2>
        <p>{t("dest.ctaBody")}</p>
        <Link className="btn btn--gold" href="/plan">
          {t("dest.ctaButton")}
        </Link>
      </section>
    </main>
  );
}
