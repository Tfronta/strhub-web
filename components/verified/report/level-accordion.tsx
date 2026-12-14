"use client";

import type { ReactNode } from "react";
import { ChevronDown, ShieldCheck, Wrench } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type { VerifiedLevel, VerifiedReport } from "@/types/verified";
import { LOG_LEGS } from "@/lib/verified/log-files";
import { classifyManual } from "@/lib/verified/status-summary";
import { cn } from "@/lib/utils";
import { HeadedProvider } from "./certificate";
import { GatesLadder } from "./gates";
import { ManualExecutionContext, ManualReproSteps, ManualSuggestions } from "./instrument";
import { OutputContent } from "./output";
import { RecordedTerminal, type ReportLog } from "./terminal";

export type VerificationLevelNumber = 1 | 2 | 3;

export interface ManualCompanionData {
  report: VerifiedReport;
  href: string;
  pdfUrl?: string;
  baseUrl?: string;
}

export function openVerificationLevel(level: VerificationLevelNumber) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("strhub:open-level", { detail: { level } }),
    );
  }
}

export function hasManualCodePatch(run: VerifiedReport): boolean {
  const prep = run.preparation;
  const summary = classifyManual({
    level: run.level,
    verdict: run.verdict?.code,
    instrument: "curated",
  });
  if (summary?.kind === "fail") return true;
  if (prep?.pr_url || prep?.fork_url) return true;
  if (
    prep?.files?.some(
      (f) =>
        Boolean(f.replaces) &&
        /\.(py|c|cc|cpp|cxx|h|hpp|sh|r|pl|groovy|rs|go|java|js|ts)$/i.test(f.path),
    )
  ) {
    return true;
  }
  return false;
}

const STATUS_PILL_STYLE: Record<
  "green" | "amber" | "red" | "slate" | "teal",
  string
> = {
  green:
    "border-success/30 bg-success/10 text-success dark:bg-success/20",
  teal:
    "border-success/30 bg-success/10 text-success dark:bg-success/20",
  amber:
    "border-warning/30 bg-warning/10 text-warning dark:bg-warning/20",
  red:
    "border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/20",
  slate:
    "border-border bg-muted text-muted-foreground",
};

const OPEN_ACCENT_STYLE: Record<
  "green" | "amber" | "red" | "slate" | "teal",
  string
> = {
  green: "border-l-4 border-l-success",
  teal: "border-l-4 border-l-success",
  amber: "border-l-4 border-l-warning",
  red: "border-l-4 border-l-destructive",
  slate: "border-l-4 border-l-muted-foreground/40",
};

export function LevelAccordionItem({
  level,
  id,
  title,
  scopeLabel,
  statusLabel,
  statusTone,
  open,
  onToggle,
  children,
}: {
  level: VerificationLevelNumber;
  id: string;
  title: string;
  scopeLabel: string;
  statusLabel: string;
  statusTone: "green" | "amber" | "red" | "slate" | "teal";
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();

  return (
    <section
      id={id}
      className={cn(
        "mt-6 scroll-mt-20 overflow-hidden rounded-xl border border-border bg-card transition-colors",
        open && OPEN_ACCENT_STYLE[statusTone],
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/35 sm:px-6"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {level}
            </span>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
              {title}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 pl-9">
            <span className="inline-flex items-center rounded-md border border-border bg-muted/50 px-2.5 py-0.5 text-sm font-medium text-muted-foreground">
              {scopeLabel}
            </span>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-0.5 text-sm font-semibold",
                STATUS_PILL_STYLE[statusTone],
              )}
            >
              {statusLabel}
            </span>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-3.5 py-1.5 text-sm font-semibold text-foreground">
          <span>
            {open ? t("verified.levels.collapse") : t("verified.levels.expand")}
          </span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
            aria-hidden
          />
        </span>
      </button>

      <div
        className={cn(
          "space-y-5 border-t bg-card p-5 sm:p-6",
          !open && "hidden",
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function ManualLevelBody({
  companion,
  panelLoci,
}: {
  companion: ManualCompanionData;
  panelLoci?: string[];
}) {
  const { t } = useLanguage();
  const run = companion.report;
  const patched = hasManualCodePatch(run);
  const hasOutput = Boolean(
    run.content_detail?.outputs?.[0]?.stats ||
      run.io_detail?.outputs?.[0] ||
      run.output_preview,
  );
  const manualLogs: ReportLog[] = companion.baseUrl
    ? LOG_LEGS.flatMap((leg) => {
        const terminal = run.terminals?.[leg];
        const filename = terminal ?? run.logs?.[leg];
        if (!filename || !/^[A-Za-z0-9_][A-Za-z0-9._-]*\.txt$/.test(filename)) return [];
        const fixture = run.datasets?.find((dataset) => dataset.leg === leg)?.fixture_source;
        return [{
          leg,
          label: t(`verified.trial.log.${fixture === "strhub" && leg === "own" ? "external" : leg}`),
          href: `${companion.baseUrl}/${filename}`,
          hasInvocation: Boolean(terminal),
        }];
      })
    : [];
  const preferredManualLog =
    run.gates?.installs === false
      ? "build"
      : run.datasets?.some((d) => d.leg === "own" && d.available)
        ? "own"
        : "external";

  return (
    <div className="space-y-5">
      <div
        className={cn(
          "flex items-start gap-3 rounded-lg border p-4",
          patched
            ? "border-warning/35 bg-warning/10 dark:bg-warning/15"
            : "border-success/35 bg-success/10 dark:bg-success/15",
        )}
      >
        {patched ? (
          <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
        ) : (
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
        )}
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-foreground">
            {patched
              ? t("verified.levels.manualModePatchTitle")
              : t("verified.levels.manualModeEnvTitle")}
          </p>
          <p className="leading-relaxed text-muted-foreground">
            {patched
              ? t("verified.levels.manualModePatchBody")
              : t("verified.levels.manualModeEnvBody")}
          </p>
        </div>
      </div>

      <ManualExecutionContext run={run} />

      {manualLogs.length > 0 && (
        <RecordedTerminal
          logs={manualLogs}
          preferredLeg={preferredManualLog}
          preflight={false}
          scrollToEnd={patched}
        />
      )}

      {run.gates && (
        <GatesLadder gates={run.gates as Record<VerifiedLevel, boolean>} hideHowToRead />
      )}

      <ManualReproSteps run={run} />

      {hasOutput && (
        <div className="space-y-2 pt-1">
          <h3 className="text-base font-semibold text-foreground">
            {t("verified.content.heading")}
          </h3>
          <HeadedProvider>
            <OutputContent
              stats={run.content_detail?.outputs?.[0]?.stats}
              io={run.io_detail?.outputs?.[0]}
              contentResolved={run.content_detail?.outputs?.[0]?.resolved}
              panelLoci={panelLoci}
              outputVerification={run.output_verification}
              verdict={run.verdict}
              gates={run.gates}
              outputPreview={run.output_preview}
              sliceScopeNote={run.slice_scope_note}
            />
          </HeadedProvider>
        </div>
      )}

      {(Boolean(run.recommendations?.length) || Boolean(run.preparation?.why?.length)) && (
        <div className="space-y-2 pt-1">
          <h3 className="text-base font-semibold text-foreground">
            {t("verified.strhubDid.sectionSuggestionsTitle")}
          </h3>
          <ManualSuggestions run={run} />
        </div>
      )}
    </div>
  );
}
