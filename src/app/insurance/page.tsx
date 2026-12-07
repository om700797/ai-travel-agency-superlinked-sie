import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import {
  INSURANCE_CLAIMS,
  INSURANCE_COVERS,
  INSURANCE_CHECKS,
  INSURANCE_EXCLUSIONS,
  INSURANCE_OFFICIAL_LINKS,
  INSURANCE_TRIPS,
} from "@/data/insurance";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("insurance.title"),
    description: t("insurance.lede"),
  };
}

export default async function InsurancePage() {
  const { t } = await getT();

  return (
    <div className="ins-page">
      <section className="page-head ins-page__head">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("insurance.breadcrumb")}>
            <Link href="/">{t("header.home")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{t("header.insurance")}</span>
          </nav>
          <p className="eyebrow">{t("insurance.eyebrow")}</p>
          <h1>{t("insurance.title")}</h1>
          <p className="lede">{t("insurance.lede")}</p>
          <p className="ins-page__disclaimer">
            <Icon name="alert" size={16} />
            {t("insurance.disclaimer")}
          </p>
        </div>
      </section>

      <section className="section ins-page__section" id="covers" aria-labelledby="ins-covers-title">
        <div className="shell">
          <div className="ins-page__head-row">
            <h2 id="ins-covers-title">{t("insurance.coversTitle")}</h2>
            <p className="ins-page__lede">{t("insurance.coversLede")}</p>
          </div>
          <div className="ins-page__split">
            <article className="ins-page__card">
              <h3>{t("insurance.coversLabel")}</h3>
              <ul className="ins-page__list">
                {INSURANCE_COVERS.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={16} />
                    <span>{t(`insurance.cover.${item}`)}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="ins-page__card ins-page__card--quiet">
              <h3>{t("insurance.exclusionsTitle")}</h3>
              <ul className="ins-page__list ins-page__list--warn">
                {INSURANCE_EXCLUSIONS.map((item) => (
                  <li key={item}>
                    <Icon name="alert" size={16} />
                    <span>{t(`insurance.exclusion.${item}`)}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
          <p className="ins-page__note">{t("insurance.coversNote")}</p>
        </div>
      </section>

      <section className="section ins-page__section ins-page__section--alt" id="before" aria-labelledby="ins-check-title">
        <div className="shell">
          <div className="ins-page__head-row">
            <h2 id="ins-check-title">{t("insurance.checkTitle")}</h2>
            <p className="ins-page__lede">{t("insurance.checkLede")}</p>
          </div>
          <ol className="ins-page__checks">
            {INSURANCE_CHECKS.map((item, index) => (
              <li key={item} className="ins-page__check">
                <span className="ins-page__check-num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{t(`insurance.check.${item}.title`)}</h3>
                <p>{t(`insurance.check.${item}.body`)}</p>
              </li>
            ))}
          </ol>
          <p className="ins-page__note">
            <Icon name="shield" size={16} />
            {t("insurance.checkNote")}
          </p>
        </div>
      </section>

      <section className="section ins-page__section" id="claims" aria-labelledby="ins-claims-title">
        <div className="shell">
          <div className="ins-page__head-row">
            <h2 id="ins-claims-title">{t("insurance.claimsTitle")}</h2>
            <p className="ins-page__lede">{t("insurance.claimsLede")}</p>
          </div>
          <ul className="ins-page__claims">
            {INSURANCE_CLAIMS.map((item) => (
              <li key={item}>
                <Icon name="check" size={16} />
                <span>{t(`insurance.claim.${item}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section ins-page__section ins-page__section--alt" id="trips" aria-labelledby="ins-trips-title">
        <div className="shell">
          <div className="ins-page__head-row">
            <h2 id="ins-trips-title">{t("insurance.tripsTitle")}</h2>
            <p className="ins-page__lede">{t("insurance.tripsLede")}</p>
          </div>
          <div className="ins-page__split">
            {INSURANCE_TRIPS.map((trip) => (
              <article key={trip} className="ins-page__card">
                <p className="eyebrow">{t(`insurance.trip.${trip}.label`)}</p>
                <h3>{t(`insurance.trip.${trip}.title`)}</h3>
                <p>{t(`insurance.trip.${trip}.body`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section ins-page__section" id="official" aria-labelledby="ins-links-title">
        <div className="shell">
          <div className="ins-page__head-row">
            <h2 id="ins-links-title">{t("insurance.linksTitle")}</h2>
            <p className="ins-page__lede">{t("insurance.linksLede")}</p>
          </div>
          <ul className="ins-page__links">
            {INSURANCE_OFFICIAL_LINKS.map((link) => (
              <li key={link.key}>
                <a
                  className="ins-page__link"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="ins-page__link-name">
                    {t(`insurance.link.${link.key}.name`)}
                    <Icon name="arrow" size={14} />
                  </span>
                  <span className="ins-page__link-body">{t(`insurance.link.${link.key}.body`)}</span>
                  <span className="ins-page__link-url">{link.url.replace(/^https:\/\//, "")}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="ins-page__note">
            <Icon name="lock" size={16} />
            {t("insurance.linksNote")}
          </p>
        </div>
      </section>
    </div>
  );
}
