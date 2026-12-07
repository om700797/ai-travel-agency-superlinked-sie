import Link from "next/link";
import { AGENCY, CATEGORIES } from "@/data/fixtures";
import { Icon } from "@/components/Icon";
import { getT } from "@/i18n/server";

export async function SiteFooter() {
  const { t } = await getT();

  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div>
            <Link className="logo" href="/">
              <span className="logo-mark" aria-hidden="true">
                <Icon name="globe" size={16} />
              </span>
              <span>
                AI Travel Agency
                <small>{t("footer.tagline")}</small>
              </span>
            </Link>
            <p className="footer-about">{t("footer.about")}</p>
          </div>

          <div className="footer-col">
            <h4>{t("footer.travelType")}</h4>
            <ul>
              {CATEGORIES.slice(0, 6).map((category) => (
                <li key={category.slug}>
                  <Link href={`/packages?category=${category.slug}`}>{category.name}</Link>
                </li>
              ))}
              <li>
                <Link href="/packages">{t("footer.travelTypesAll")}</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>{t("footer.popularTrips")}</h4>
            <ul>
              <li>
                <Link href="/packages/chardham-yatra-by-road">{t("footer.tripChardham")}</Link>
              </li>
              <li>
                <Link href="/packages/ladakh-adventure-7-days">{t("footer.tripLadakh")}</Link>
              </li>
              <li>
                <Link href="/packages/kerala-honeymoon">{t("footer.tripKerala")}</Link>
              </li>
              <li>
                <Link href="/packages/dubai-job-starter">{t("footer.tripDubai")}</Link>
              </li>
              <li>
                <Link href="/packages/thailand-group-tour">{t("footer.tripThailand")}</Link>
              </li>
              <li>
                <Link href="/documents">{t("footer.documentsVault")}</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>{t("footer.desk")}</h4>
            <div className="footer-contact">
              <span>{t("footer.planningNote")}</span>
              <span>
                <Link href="/plan">{t("footer.planJourney")}</Link>
              </span>
              <span>
                <Link href="/guide">{t("footer.guide")}</Link>
              </span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span suppressHydrationWarning>
            {t("footer.copyright", { year: new Date().getFullYear(), agency: AGENCY.name })}
          </span>
          <span>
            {t("footer.photos")}
            <Link href="/credits">{t("footer.creditsLink")}</Link>
          </span>
          <span>
            <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">
              {t("footer.rates")}
            </a>
          </span>
          <span className="footer-langnote">{t("footer.translate")}</span>
        </div>
      </div>
    </footer>
  );
}
