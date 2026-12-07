import type { Metadata } from "next";
import Link from "next/link";
import { AiSuggestions } from "@/components/AiSuggestions";
import PlanWizard from "@/components/PlanWizard";
import { getT } from "@/i18n/server";

export const metadata: Metadata = {
  title: "Journey planner - AI Travel Agency",
  description: "Door to destination: first mile, flight, train or bus, arrival transfer, stay, sightseeing and back, with official booking links on every leg.",
};

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ to?: string; from?: string; mode?: string }>;
}) {
  const { to, from, mode } = await searchParams;
  const { t } = await getT();
  return (
    <main className="page plan-page">
      <header className="page-head">
        <p className="eyebrow">{t("plan.eyebrow")}</p>
        <h1>{t("plan.title")}</h1>
        <p className="lede">{t("plan.lede")}</p>
        <p className="muted small">{t("plan.note1")}</p>
        <p className="muted small">
          {t("plan.note2Before")}
          <Link href="/destinations">{t("plan.note2Link")}</Link>
          {t("plan.note2After")}
        </p>
      </header>
      <PlanWizard initialDestination={to} initialOrigin={from} initialMode={mode} />
      <div className="shell plan-ai">
        <AiSuggestions
          heading={t("plan.aiTitle")}
          note={t("plan.aiNote")}
          suggestions={[
            { label: t("plan.aiQ1"), prompt: t("plan.aiQ1Prompt") },
            { label: t("plan.aiQ2"), prompt: t("plan.aiQ2Prompt") },
            { label: t("plan.aiQ3"), prompt: t("plan.aiQ3Prompt") },
          ]}
        />
      </div>
    </main>
  );
}
