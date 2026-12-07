"use client";

import Link from "next/link";
import { CATEGORIES } from "@/data/fixtures";
import { nightsLabel } from "@/lib/format";
import { AI_PHOTO_CREDIT, isPhotoSet } from "@/data/photoSets";
import { PhotoImage } from "@/components/PhotoImage";
import type { TravelPackage } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { useLocaleContext } from "@/i18n/LocaleProvider";

export function PackageCard({ pkg, priority = false }: { pkg: TravelPackage; priority?: boolean }) {
  const { t } = useLocaleContext();
  const categoryName = CATEGORIES.find((category) => category.slug === pkg.categories[0])?.name;

  return (
    <Link className="pkg-card" href={`/packages/${pkg.slug}`}>
      <div className="pkg-media">
        {pkg.image ? (
          <PhotoImage
            src={pkg.image}
            alt={pkg.imageAlt ?? pkg.title}
            sizes="(max-width: 620px) 100vw, (max-width: 900px) 50vw, 33vw"
            priority={priority}
            fit="cover"
          />
        ) : null}
        <span className="pkg-region">{pkg.region}</span>
        {isPhotoSet(pkg.image) ? <span className="photo-credit">{AI_PHOTO_CREDIT}</span> : null}
      </div>
      <div className="pkg-body">
        <span className="pkg-kicker">
          {categoryName} · {pkg.destination}
        </span>
        <h3 className="pkg-title">{pkg.title}</h3>
        <div className="pkg-meta">
          <span>
            <Icon name="calendar" size={14} />
            {nightsLabel(pkg.nights, pkg.days)}
          </span>
          <span>
            <Icon name="pin" size={14} />
            {pkg.startCity}
          </span>
        </div>
        <div className="pkg-foot">
          <div className="pkg-price pkg-price--note">{t("price.note")}</div>
          <span className="pkg-cta">
            {t("card.view")}
            <Icon name="arrow" size={15} />
          </span>
        </div>
      </div>
    </Link>
  );
}
