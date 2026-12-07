import Link from "next/link";
import { AiSuggestions } from "@/components/AiSuggestions";
import { Icon } from "@/components/Icon";
import { HomeRegionHero } from "@/components/HomeRegionHero";
import { MontageSection } from "@/components/MontageSection";
import { ACTIVE_FAITHS, pilgrimagesByFaith } from "@/data/pilgrimages";
import { TRAVEL_CATEGORIES } from "@/data/travelFor";
import { getLocale } from "@/i18n/server";
import { createTranslator } from "@/i18n";

const SERVICES = [
  { href: "/flights", icon: "plane", label: "header.flights", note: "home.svcNote.flights" },
  { href: "/trains", icon: "train", label: "header.trains", note: "home.svcNote.trains" },
  { href: "/hotels", icon: "bed", label: "header.hotels", note: "home.svcNote.hotels" },
  { href: "/buses", icon: "bus", label: "header.buses", note: "home.svcNote.buses" },
  { href: "/cars", icon: "car", label: "header.cabs", note: "home.svcNote.cabs" },
  { href: "/flight-status", icon: "clock", label: "header.flightStatus", note: "home.svcNote.flightStatus" },
  { href: "/packages", icon: "compass", label: "header.packages", note: "home.svcNote.packages" },
  { href: "/documents", icon: "file", label: "header.documents", note: "home.svcNote.documents" },
] as const;

export default async function HomePage() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const travellers = TRAVEL_CATEGORIES.slice(0, 6);
  const pilgrimages = ACTIVE_FAITHS.flatMap((faith) =>
    pilgrimagesByFaith(faith).slice(0, 1).map((pilgrimage) => ({ ...pilgrimage, faith })),
  );

  return (
    <div className="console-home">
      <HomeRegionHero />

      <section className="section home-ai" aria-labelledby="home-ai-title">
        <div className="shell">
          <p className="eyebrow">{t("home.aiEyebrow")}</p>
          <AiSuggestions
            heading={t("home.aiTitle")}
            note={t("home.aiLede")}
            suggestions={[
              { label: t("home.aiQ1"), prompt: t("home.aiQ1Prompt") },
              { label: t("home.aiQ2"), prompt: t("home.aiQ2Prompt") },
              { label: t("home.aiQ3"), prompt: t("home.aiQ3Prompt") },
            ]}
          />
        </div>
      </section>

      <MontageSection
        label={t("home.montageLabel")}
        title={t("home.montageTitle")}
        body={t("home.montageBody")}
        playLabel={t("home.montagePlay")}
        pauseLabel={t("home.montagePause")}
        caption={t("home.montageCaption")}
        credit={t("home.montageCredit")}
      />

      <section className="section home-desk" aria-labelledby="home-svc-title">
        <div className="shell">
          <div className="home-sec-head">
            <p className="eyebrow">{t("home.servicesEyebrow")}</p>
            <h2 id="home-svc-title">{t("home.servicesTitle")}</h2>
            <p className="home-sec-head__lede">{t("home.servicesLede")}</p>
          </div>
          <ul className="home-desk__grid">
            {SERVICES.map((service) => (
              <li key={service.href}>
                <Link className="home-desk__row" href={service.href}>
                  <span className="home-desk__icon" aria-hidden="true">
                    <Icon name={service.icon} size={18} />
                  </span>
                  <span className="home-desk__text">
                    <span className="home-desk__label">{t(service.label)}</span>
                    <span className="home-desk__note">{t(service.note)}</span>
                  </span>
                  <Icon name="arrow" size={14} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section home-guides" aria-labelledby="home-guides-title">
        <div className="shell">
          <div className="home-sec-head">
            <p className="eyebrow">{t("home.guidesEyebrow")}</p>
            <h2 id="home-guides-title">{t("home.guidesTitle")}</h2>
            <p className="home-sec-head__lede">{t("home.guidesLede")}</p>
          </div>
          <div className="home-guides__cols">
            <div className="home-guides__col">
              <h3>{t("travelFor.railTitle")}</h3>
              <p className="home-guides__lede">{t("travelFor.railLede")}</p>
              <ul className="home-guides__list">
                {travellers.map((category) => (
                  <li key={category.slug}>
                    <Link className="tf-rail__chip" href={`/travel-for/${category.slug}`}>
                      <Icon name={category.icon} size={15} />
                      {t(`travelFor.cat.${category.slug}.name`)}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="home-guides__all" href="/travel-for">
                {t("travelFor.railAll")}
                <Icon name="arrow" size={14} />
              </Link>
            </div>
            <div className="home-guides__col">
              <h3>{t("home.pgRailTitle")}</h3>
              <p className="home-guides__lede">{t("home.pgRailLede")}</p>
              <ul className="home-guides__list">
                {pilgrimages.map((pilgrimage) => (
                  <li key={pilgrimage.slug}>
                    <Link
                      className="tf-rail__chip"
                      href={`/pilgrimages#pilgrimage-${pilgrimage.slug}`}
                    >
                      <Icon name="pin" size={14} />
                      {pilgrimage.name}
                      <span className="home-chip__faith">
                        {t(`pilgrimages.faith.${pilgrimage.faith}`)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="home-guides__all" href="/pilgrimages">
                {t("home.pgRailAll")}
                <Icon name="arrow" size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section ins-home" aria-labelledby="ins-home-title">
        <div className="shell">
          <div className="ins-home__card">
            <div className="ins-home__copy">
              <p className="eyebrow">{t("insurance.homeEyebrow")}</p>
              <h2 id="ins-home-title">{t("insurance.homeTitle")}</h2>
              <p className="lede">{t("insurance.homeBody")}</p>
              <Link className="btn btn--gold" href="/insurance">
                {t("insurance.homeLink")}
                <Icon name="arrow" size={16} />
              </Link>
            </div>
            <ul className="ins-home__points">
              <li>
                <Link className="ins-home__point" href="/insurance#covers">
                  <Icon name="shield" size={16} />
                  <span>{t("insurance.homePoint1")}</span>
                  <Icon name="arrow" size={14} />
                </Link>
              </li>
              <li>
                <Link className="ins-home__point" href="/insurance#before">
                  <Icon name="check" size={16} />
                  <span>{t("insurance.homePoint2")}</span>
                  <Icon name="arrow" size={14} />
                </Link>
              </li>
              <li>
                <Link className="ins-home__point" href="/insurance#claims">
                  <Icon name="file" size={16} />
                  <span>{t("insurance.homePoint3")}</span>
                  <Icon name="arrow" size={14} />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
