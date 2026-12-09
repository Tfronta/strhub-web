"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Info, Lightbulb } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";
import { buildConstructiveFeedback } from "@/lib/verified/constructive-feedback";
import type { VerifiedReport } from "@/types/verified";
import { InlineCodeText } from "./inline-code";

export function ConstructiveFeedbackCard({
  report,
  buildLogHref,
  runLogHref,
  recommendations = [],
}: {
  report: VerifiedReport;
  buildLogHref?: string;
  runLogHref?: string;
  recommendations?: string[];
}) {
  const { t, language } = useLanguage();
  const [buildLogText, setBuildLogText] = useState("");
  const [runLogText, setRunLogText] = useState("");

  useEffect(() => {
    if (!buildLogHref) {
      setBuildLogText("");
      return;
    }
    const controller = new AbortController();
    fetch(buildLogHref, { signal: controller.signal, redirect: "error" })
      .then((res) => (res.ok ? res.text() : ""))
      .then((txt) => {
        if (!controller.signal.aborted) setBuildLogText(txt.slice(-32_000));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [buildLogHref]);

  useEffect(() => {
    if (!runLogHref) {
      setRunLogText("");
      return;
    }
    const controller = new AbortController();
    fetch(runLogHref, { signal: controller.signal, redirect: "error" })
      .then((res) => (res.ok ? res.text() : ""))
      .then((txt) => {
        if (!controller.signal.aborted) setRunLogText(txt.slice(-32_000));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [runLogHref]);

  const summary = buildConstructiveFeedback({
    report,
    buildLogText,
    runLogText,
    recommendations,
    t,
    language,
  });

  const Icon =
    summary.tone === "positive"
      ? CheckCircle2
      : summary.tone === "scope"
        ? Info
        : Lightbulb;

  return (
    <div
      className={cn(
        "mt-4 rounded-lg border p-5 space-y-4 text-base leading-relaxed",
        summary.tone === "positive"
          ? "border-success/30 bg-success/5 dark:bg-success/10"
          : summary.tone === "scope"
            ? "border-border bg-muted/30"
            : "border-info/30 bg-info/5 dark:bg-info/10",
      )}
    >
      <div className="space-y-1.5">
        <div
          className={cn(
            "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider",
            summary.tone === "positive"
              ? "text-success"
              : summary.tone === "scope"
                ? "text-muted-foreground"
                : "text-info",
          )}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden />
          <span>{summary.eyebrow}</span>
        </div>
        <h3 className="text-base sm:text-lg font-semibold text-foreground">
          {summary.headline}
        </h3>
        <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
          <InlineCodeText text={summary.lead} />
        </p>
      </div>

      {summary.items.length > 0 && (
        <ul className="space-y-3">
          {summary.items.map((item) => (
            <li
              key={item.id}
              className="rounded-md border border-border bg-card p-3.5 sm:p-4 space-y-2 text-sm sm:text-base"
            >
              <p className="leading-relaxed text-muted-foreground">
                <strong className="font-semibold text-foreground">
                  {t("verified.constructive.labelObserved")}
                </strong>{" "}
                <InlineCodeText text={item.observed} />
              </p>
              <p className="leading-relaxed text-foreground">
                <strong
                  className={cn(
                    "font-semibold",
                    summary.tone === "positive" ? "text-success" : "text-info",
                  )}
                >
                  {t("verified.constructive.labelSuggestion")}
                </strong>{" "}
                <InlineCodeText text={item.suggestion} />
              </p>
            </li>
          ))}
        </ul>
      )}

      {summary.honestBoundaryNote && (
        <p className="rounded-md border border-border bg-card/80 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
          <InlineCodeText text={summary.honestBoundaryNote} />
        </p>
      )}
    </div>
  );
}
