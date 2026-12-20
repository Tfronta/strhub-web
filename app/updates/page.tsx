"use client";

import { PageTitle } from "@/components/page-title";
import { useLanguage } from "@/contexts/language-context";
import { formatIsoDate } from "@/lib/dates";
import { renderLinks } from "@/lib/i18n/renderLinks";
import { SITE_UPDATES } from "@/lib/updates";

export default function UpdatesPage() {
  const { t, language } = useLanguage();
  const updates = [...SITE_UPDATES].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10">
      <PageTitle title={t("updates.title")} description={t("updates.lead")} />

      <div className="mt-8 space-y-10">
        {updates.map((update) => {
          const entry = `updates.entries.${update.id}`;
          return (
            <article key={update.id} id={update.id} className="scroll-mt-24 space-y-3">
              <header className="space-y-1">
                <time dateTime={update.date} className="text-sm font-medium text-muted-foreground">
                  {formatIsoDate(update.date, language)}
                </time>
                <h2 className="text-xl font-semibold tracking-tight">{t(`${entry}.title`)}</h2>
              </header>
              <ul className="list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground marker:text-primary">
                {update.points.map((point) => (
                  <li key={point}>{renderLinks(t(`${entry}.points.${point}`))}</li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
