import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { WonderCard } from "@/components/WonderCard";
import { WONDERS, WONDER_NUMERALS } from "@/data/wonders";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("wonders.title"),
    description: t("wonders.metaList"),
  };
}

export default async function WondersPage() {
  const { t } = await getT();

  return (
    <div className="wonders-page">
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("wonders.breadcrumb")}>
            <Link href="/">{t("wonders.home")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{t("header.wonders")}</span>
          </nav>
          <p className="eyebrow" style={{ marginTop: "var(--s-4)" }}>
            {t("wonders.eyebrow")}
          </p>
          <h1>{t("wonders.title")}</h1>
          <p className="lede">{t("wonders.lede")}</p>
          <p className="wonders-count">{t("wonders.pages", { count: WONDERS.length })}</p>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <p className="wonders-disclaimer">{t("wonders.disclaimer")}</p>
          {WONDERS.length === 0 ? (
            <p className="wonders-empty">{t("wonders.empty")}</p>
          ) : (
            <div className="wonders-grid">
              {WONDERS.map((wonder, index) => (
                <WonderCard
                  key={wonder.slug}
                  wonder={wonder}
                  numeral={WONDER_NUMERALS[index]}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
