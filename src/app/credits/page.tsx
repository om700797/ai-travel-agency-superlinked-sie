import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@/components/Icon";
import { IMAGE_CREDITS, type ImageCredit } from "@/data/imageCredits";
import { getT } from "@/i18n/server";

export const metadata: Metadata = {
  title: "Photo credits",
  description:
    "Every photo on the site with its photographer, licence and source — from Unsplash, Pexels and Wikimedia Commons.",
};

function sourceLabel(credit: ImageCredit): string {
  if (credit.sourceName) return credit.sourceName;
  if (credit.source.includes("commons.wikimedia.org")) return "Wikimedia Commons";
  return "source";
}

export default async function CreditsPage() {
  const { t } = await getT();
  return (
    <>
      <section className="page-head">
        <div className="shell">
          <nav className="breadcrumb" aria-label={t("credits.breadcrumb")}>
            <Link href="/">{t("credits.home")}</Link>
            <Icon name="chevron" size={14} style={{ transform: "rotate(-90deg)" }} />
            <span>{t("credits.title")}</span>
          </nav>
          <p className="eyebrow" style={{ marginTop: "var(--s-4)" }}>
            {t("credits.eyebrow", { count: IMAGE_CREDITS.length })}
          </p>
          <h1>{t("credits.heading")}</h1>
          <p className="lede">{t("credits.lede")}</p>
        </div>
      </section>

      <section className="shell credits">
        <ul className="credits__list">
          {IMAGE_CREDITS.map((credit) => (
            <li className="credits__item" key={credit.file}>
              <span className="credits__media">
                <Image
                  src={credit.file}
                  alt={credit.subject}
                  fill
                  sizes="(max-width: 640px) 40vw, 150px"
                />
              </span>
              <span className="credits__body">
                <strong>{credit.subject}</strong>
                <span className="credits__artist">
                  {credit.artist || t("credits.unknownPhotographer")}
                </span>
                <span className="credits__meta">
                  {credit.generated ? (
                    <span>{t("credits.generated")}</span>
                  ) : (
                    <>
                      <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">
                        {credit.license}
                      </a>
                      {" · "}
                      <a href={credit.source} target="_blank" rel="noopener noreferrer">
                        {sourceLabel(credit)}
                      </a>
                    </>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="credits__note">{t("credits.note")}</p>
      </section>
    </>
  );
}
