import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { Wonder } from "@/data/wonders";
import type { TFunction } from "@/i18n";

type WonderCardProps = {
  wonder: Wonder;
  numeral: string;
  t: TFunction;
};

export function WonderCard({ wonder, numeral, t }: WonderCardProps) {
  const name = t(wonder.nameKey);
  return (
    <Link
      href={`/wonders/${wonder.slug}`}
      className="wonders-card"
      aria-label={t("wonders.cardOpen", { name })}
    >
      <div className="wonders-card__media">
        <Image
          src={wonder.image.src}
          alt={t(wonder.image.altKey)}
          fill
          sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 320px"
          style={{ objectFit: "cover" }}
        />
        <span className="wonders-card__numeral" aria-hidden="true">
          {numeral}
        </span>
      </div>
      <div className="wonders-card__body">
        <p className="wonders-card__place">{t(wonder.placeKey)}</p>
        <h3>{name}</h3>
        {wonder.honorary ? (
          <span className="wonders-tag">{t("wonders.honorary")}</span>
        ) : null}
        <p className="wonders-card__blurb">{t(wonder.blurbKey)}</p>
        <span className="wonders-card__go">
          {t("wonders.reach")}
          <Icon name="arrow" size={16} />
        </span>
      </div>
    </Link>
  );
}
