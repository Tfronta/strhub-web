"use client";

/**
 * The cover, as the certificate has it: the label and the panel, the tool
 * and its version, then the table a reviewer looks for first — when it was
 * verified, the commit in full with a link to it, the result, the rung
 * reached, the permanent link, the files — and the scope of the report in
 * its own box. What a person holding the PDF and the page sees in the same
 * place on both.
 */
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowDown, ArrowRight, ArrowUpRight, Check, ClipboardCheck, Copy, ExternalLink, FileDown, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/language-context";
import type { VerifiedCertificate, VerifiedReport } from "@/types/verified";
import {
  isCliMappingPause,
  isGenuineScopeBoundary,
  isStrictRuns,
  TONE,
  type BadgeDisplay,
} from "@/lib/verified/badge";
import { classifyManual } from "@/lib/verified/status-summary";
import { upstreamNote } from "@/lib/verified/upstream-note";
import { formatDate } from "@/lib/verified/format-date";
import { GUIDE_URL } from "@/lib/verified/step1";
import { cn } from "@/lib/utils";
import type { PanelKind } from "@/lib/verified/dataset-provenance";
import type { PriorManualMatch } from "@/lib/verified/existing-match";
import { KvTable, type KvRow } from "./certificate";
import type { ExistingManualSummary } from "./human-conclusion";
import { InlineCodeText, manualLocale } from "./inline-code";
import {
  hasManualCodePatch,
  openVerificationLevel,
  type ManualCompanionData,
  type VerificationLevelNumber,
} from "./level-accordion";

export function describeStep1Outcome(
  report: VerifiedReport,
  t: (key: string, vars?: Record<string, string>) => string,
): string {
  const gates = report.gates ?? {};
  const code = report.verdict?.code;
  const step1Code = report.step1?.code;
  const passed = isStrictRuns(report);

  if (passed) {
    return t("verified.assisted.dualStep1Passed");
  }
  if (isCliMappingPause(report)) {
    const k = gates.installs
      ? "verified.assisted.dualStep1InstalledCliPaused"
      : "verified.assisted.dualStep1CliMappingPaused";
    return t(k) !== k ? t(k) : t("verified.assisted.dualStep1ScopeBoundary");
  }
  if (isGenuineScopeBoundary(report)) {
    return t("verified.assisted.dualStep1ScopeBoundary");
  }
  if (code === "undetermined" || step1Code === "cannot_tell") {
    return gates.installs
      ? t("verified.assisted.dualStep1InstalledNotRun")
      : t("verified.assisted.dualStep1MissingDocs");
  }
  if (gates.runs && !gates.io) {
    return t("verified.assisted.dualStep1StoppedOutput");
  }
  if (gates.installs && !gates.runs) {
    return t("verified.assisted.dualStep1StoppedRun");
  }
  return t("verified.assisted.dualStep1StoppedInstall");
}

export function Cover({
  report,
  certificate,
  level,
  panel,
  title,
  slug,
  datasetsLabel,
  permalink,
  ciRunUrl,
  trialUrl,
  staticPageUrl,
  pdfUrl,
  jsonUrl,
  isManualRun,
  manualCompanion,
  exactManual,
  priorManual,
  hasNextSteps = false,
  openLevels,
}: {
  report: VerifiedReport;
  certificate: VerifiedCertificate;
  level: BadgeDisplay;
  panel: PanelKind | null;
  title: string;
  slug: string;
  datasetsLabel?: string;
  /** The page's own permanent address; none for a trial, which is published nowhere. */
  permalink?: string;
  ciRunUrl?: string;
  trialUrl?: string;
  staticPageUrl?: string;
  pdfUrl?: string;
  jsonUrl?: string;
  isManualRun?: boolean;
  manualCompanion?: ManualCompanionData | null;
  exactManual?: ExistingManualSummary | null;
  priorManual?: PriorManualMatch | null;
  hasNextSteps?: boolean;
  openLevels?: Record<VerificationLevelNumber, boolean>;
}) {
  const { t, language } = useLanguage();
  const [copiedTrial, setCopiedTrial] = useState(false);
  const sha = report.source.ref_resolved ?? report.source.ref ?? "";
  const repo = report.source.repo.replace(/\/+$/, "");
  const commitUrl = /^https:\/\/github\.com\//.test(repo) && /^[0-9a-f]{7,40}$/i.test(sha) ? `${repo}/commit/${sha}` : null;
  const isManual =
    Boolean(isManualRun) ||
    report.instrument === "curated" ||
    report.environment?.source === "prepared" ||
    Boolean(report.preparation);
  const selfManual = isManual
    ? classifyManual({
        level: report.level,
        verdict: report.verdict?.code,
        instrument: "curated",
      })
    : null;

  async function copyTrialLink() {
    if (!trialUrl) return;
    try {
      const full = trialUrl.startsWith("http") || typeof window === "undefined"
        ? trialUrl
        : `${window.location.origin}${trialUrl}`;
      await navigator.clipboard.writeText(full);
      setCopiedTrial(true);
      setTimeout(() => setCopiedTrial(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  const up = report.upstream;
  const upstreamText = upstreamNote(up, t);
  const refIsFinding = up?.ref_exists === false || up?.repo_exists === false;

  const envAndDataValue = [report.environment?.os?.join(", "), datasetsLabel]
    .filter(Boolean)
    .join(" · ");

  const fork = report.source?.fork?.is_fork ? report.source.fork : null;
  const forkParentUrl =
    fork?.parent_url || (fork?.parent ? `https://github.com/${fork.parent}` : "");
  const forkFilesChanged = String(fork?.files_changed ?? 0);
  const forkSummaryText = fork
    ? fork.kind === "code" || (fork.counts?.code ?? 0) > 0
      ? t("verified.certificate.cover.forkCodeBody", { count: forkFilesChanged })
      : fork.kind === "documentation_and_data" || (fork.counts?.data ?? 0) > 0
        ? t("verified.certificate.cover.forkDocDataBody", { count: forkFilesChanged })
        : t("verified.certificate.cover.forkDocOnlyBody", { count: forkFilesChanged })
    : "";

  // Two runs, two dates: the manual run can be repeated later than the
  // automated one, and one date alone would misdate it.
  const manualGenerated = manualCompanion?.report.generated;
  const dateValue = manualGenerated
    ? [
        t("verified.certificate.cover.dateAuto", { date: formatDate(report.generated, language) }),
        t("verified.certificate.cover.dateManual", { date: formatDate(manualGenerated, language) }),
      ].join(" · ")
    : formatDate(report.generated, language);

  const rows: KvRow[] = [
    { label: t("verified.certificate.cover.date"), value: dateValue },
    ...(repo
      ? [
          {
            label: t("verified.certificate.cover.repository"),
            value: (
              <div className="space-y-1">
                <a
                  href={repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 break-all font-medium text-primary hover:underline"
                >
                  <span>{repo}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                {fork?.parent && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    <span>{t("verified.certificate.cover.forkOfLead")} </span>
                    <a
                      href={forkParentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
                    >
                      {fork.parent}
                    </a>
                    {forkSummaryText ? <span>. {forkSummaryText}</span> : null}
                    {fork.compare_url && (
                      <>
                        {" "}
                        <a
                          href={fork.compare_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                        >
                          <span>{t("verified.certificate.cover.forkCompare")}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </>
                    )}
                  </p>
                )}
              </div>
            ),
          },
        ]
      : []),
    {
      label: t("verified.certificate.cover.commit"),
      value: (
        <div className="space-y-1">
          <span className="inline-flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-muted px-1.5 py-0.5 text-sm">{sha}</code>
            {commitUrl && (
              <a href={commitUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                {t("verified.certificate.cover.viewCommit")} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {report.source.committed && (
              <span className="text-sm text-muted-foreground">{t("verified.commitMadeOn", { date: formatDate(report.source.committed, language) })}</span>
            )}
          </span>
          {upstreamText && (
            <p className={cn("text-sm", refIsFinding ? "text-warning" : "text-muted-foreground")}>
              {upstreamText}
            </p>
          )}
        </div>
      ),
    },
    ...(envAndDataValue
      ? [
          {
            label: datasetsLabel
              ? t("verified.certificate.cover.envAndData")
              : t("verified.environment"),
            value: envAndDataValue,
          },
        ]
      : []),
    {
      label: t("verified.mode.tableLabel"),
      value: isManual
        ? t("verified.mode.manualDetail")
        : manualCompanion
          ? t("verified.mode.unifiedDetail")
          : report.assisted_run?.attempted || report.assisted_run?.evaluated
            ? t("verified.mode.autoLevelsDetail")
            : t("verified.mode.autoDetail"),
    },
    ...(!report.assisted_run?.attempted && !report.assisted_run?.evaluated && !manualCompanion
      ? [{ label: t("verified.certificate.cover.reached"), value: certificate.summary.reached }]
      : []),
    ...(() => {
      if (report.assisted_run?.attempted || report.assisted_run?.evaluated || Boolean(manualCompanion)) return [];
      const loc = manualLocale(report, language);
      const whyText = isManual
        ? (loc?.plain_why ||
            report.certificate?.summary?.why ||
            (selfManual?.kind === "fail"
              ? t("verified.strhubDid.plainWhyFail")
              : t("verified.strhubDid.plainWhyPass")))
        : certificate.summary.why;
      return whyText
        ? [{
            label: t("verified.certificate.summary.why"),
            value: <InlineCodeText text={whyText} />,
          }]
        : [];
    })(),
    ...(!permalink
      ? [{
          label: t("verified.certificate.cover.permalink"),
          value: (
            <span className="inline-flex flex-wrap items-center gap-3">
              <span className="text-muted-foreground">{t("verified.certificate.cover.notPublished")}</span>
              {trialUrl && (
                <button
                  type="button"
                  onClick={copyTrialLink}
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  {copiedTrial ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedTrial ? t("verified.certificate.cover.trialLinkCopied") : t("verified.certificate.cover.copyTrialLink")}
                </button>
              )}
            </span>
          ),
        }]
      : []),
  ];
  if (pdfUrl) {
    rows.push({
      label: t("verified.files.heading"),
      value: (
        <a
          href={pdfUrl}
          download
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          <FileDown className="h-4 w-4" /> {t("verified.files.pdf")}
        </a>
      ),
    });
  }

  const headerTheme: "teal" | "amber" | "red" | "slate" = isManual
    ? selfManual?.kind === "fail"
      ? "red"
      : "teal"
    : level.tone === "green" || level.tone === "tealSoft"
      ? "teal"
      : level.tone === "amber"
        ? "amber"
        : level.tone === "red"
          ? "red"
          : "slate";

  return (
    <div
      className={cn(
        "mt-6 overflow-hidden rounded-lg border border-t-4 bg-card",
        headerTheme === "teal" && "border-t-success",
        headerTheme === "amber" && "border-t-warning",
        headerTheme === "red" && "border-t-destructive",
        headerTheme === "slate" && "border-t-muted-foreground/40",
      )}
    >
      {/* Top prominent institutional banner + document actions */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 sm:px-6",
          headerTheme === "teal" &&
            "border-success/25 bg-success/10 text-success dark:bg-success/15",
          headerTheme === "amber" &&
            "border-warning/25 bg-warning/10 text-warning dark:bg-warning/15",
          headerTheme === "red" &&
            "border-destructive/25 bg-destructive/10 text-destructive dark:bg-destructive/15",
          headerTheme === "slate" &&
            "border-border bg-muted/55 text-foreground",
        )}
      >
        <div className="inline-flex items-center gap-2.5">
          {isManual ? (
            <ClipboardCheck
              className={cn(
                "h-5 w-5 shrink-0",
                headerTheme === "red"
                  ? "text-destructive"
                  : "text-success",
              )}
              aria-hidden
            />
          ) : (
            <ShieldCheck
              className={cn(
                "h-5 w-5 shrink-0",
                headerTheme === "teal" && "text-success",
                headerTheme === "amber" && "text-warning",
                headerTheme === "red" && "text-destructive",
                headerTheme === "slate" && "text-muted-foreground",
              )}
              aria-hidden
            />
          )}
          <span className="text-sm sm:text-base font-bold tracking-wide">
            {isManual
              ? t("verified.mode.bannerManual")
              : manualCompanion
                ? t("verified.mode.eyebrowUnified")
                : t("verified.mode.eyebrowAuto")}
          </span>
        </div>

        {pdfUrl && (
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={pdfUrl}
              download
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border bg-background/95 px-3 py-1.5 text-sm sm:text-sm font-semibold shadow-sm transition-colors",
                headerTheme === "teal"
                  ? "border-success/40 text-success hover:bg-success/10"
                  : "border-border text-foreground hover:bg-muted",
              )}
            >
              <FileDown className="h-4 w-4" />
              {t("verified.files.pdf")}
            </a>
          </div>
        )}
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            {title}
            {report.tool.version && (
              <>
                {" "}
                <span className="ml-2 align-middle text-xl sm:text-2xl font-semibold text-muted-foreground">
                  {report.tool.version}
                </span>
              </>
            )}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {isManual && selfManual ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-sm font-bold tabular-nums",
                  selfManual.kind === "fail"
                    ? "border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/20"
                    : "border-success/30 bg-success/10 text-success dark:bg-success/20",
                )}
              >
                {selfManual.kind === "fail" ? (
                  <X className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" aria-hidden />
                ) : (
                  <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" aria-hidden />
                )}
                <span>{t("verified.statusTag.manualLabel")}</span>
                <span className="opacity-55">·</span>
                <span>
                  {selfManual.kind === "fail"
                    ? t("verified.statusTag.manual.fail", { passed: String(selfManual.gatesPassed), total: "5" })
                    : selfManual.kind === "pass_errors"
                      ? t("verified.statusTag.manual.passErrors", { passed: String(selfManual.gatesPassed), total: "5" })
                      : t("verified.statusTag.manual.pass", { passed: String(selfManual.gatesPassed), total: "5" })}
                </span>
              </span>
            ) : (
              <>
                <Badge className={cn("w-fit px-3 py-1 text-sm font-bold", TONE[level.tone])}>
                  {level.label}
                </Badge>
                {isStrictRuns(report) &&
                  (report.output_verification?.content_verified === false ||
                    report.verdict?.content_verified === false ||
                    report.gates?.content === false) && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-0.5 text-xs font-semibold text-warning dark:bg-warning/20">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />
                      {t("verified.content.unverifiedBadge")}
                    </span>
                  )}
              </>
            )}
          </div>
        </div>
        <KvTable rows={rows} labelWidth="12.5rem" />

      {!isManual &&
        (report.assisted_run?.attempted ||
          report.assisted_run?.evaluated ||
          Boolean(manualCompanion) ||
          Boolean(exactManual) ||
          Boolean(priorManual)) && (() => {
          const strictPassed = isStrictRuns(report);
          const assisted = report.assisted_run;
          const manualSummary = manualCompanion
            ? classifyManual({
                level: manualCompanion.report.level,
                verdict: manualCompanion.report.verdict?.code,
                instrument: "curated",
              })
            : null;
          const manualPassed = manualCompanion
            ? manualSummary?.kind === "pass" || manualSummary?.kind === "pass_errors"
            : Boolean(exactManual?.passed);
          const hasExactManual = Boolean(manualCompanion || exactManual);
          const manualPatched = manualCompanion
            ? hasManualCodePatch(manualCompanion.report)
            : false;
          const isOpen1 = Boolean(openLevels?.[1]);
          const isOpen2 = Boolean(openLevels?.[2]);
          const isOpen3 = Boolean(openLevels?.[3]);

          return (
            <div className="mt-6 border-t border-border pt-5 space-y-4">
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
                  {t("verified.levels.progressionTitle")}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t("verified.levels.progressionLead")}
                </p>
              </div>
              <div className="grid gap-3.5 md:grid-cols-3">
                {/* Stage 1: Literal from repository */}
                <div
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-4 text-sm transition-colors",
                    strictPassed
                      ? "border-success/35 bg-success/5 dark:bg-success/10"
                      : "border-border bg-background/80 dark:bg-muted/25",
                    isOpen1 && "ring-2 ring-primary/25",
                  )}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-base font-semibold leading-snug text-foreground">
                        {t("verified.levels.card1Title")}
                      </p>
                      <span className="inline-flex items-center rounded-md border border-border bg-muted px-2 py-0.5 text-sm font-semibold text-muted-foreground">
                        {t("verified.levels.badgeAuto")}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {t("verified.levels.card1How")}
                    </p>
                    <div className="border-t border-border/70 pt-2.5">
                      <p
                        className={cn(
                          "text-sm font-semibold leading-relaxed",
                          strictPassed
                            ? "text-success"
                            : "text-foreground",
                        )}
                      >
                        {describeStep1Outcome(report, t)}
                      </p>
                    </div>
                  </div>
                  <a
                    href="#verified-literal-run"
                    onClick={() => openVerificationLevel(1)}
                    className={cn(
                      "mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline",
                      isOpen1 ? "text-foreground/80" : "text-primary",
                    )}
                  >
                    <span>
                      {isOpen1
                        ? t("verified.levels.showingBelow")
                        : t("verified.levels.openLevel1")}
                    </span>
                    <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </a>
                </div>

                {/* Stage 2: Automated with standard adjustments (repo untouched) */}
                <div
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-4 text-sm transition-colors",
                    assisted?.passed
                      ? "border-warning/35 bg-warning/5 dark:bg-warning/10"
                      : "border-border bg-background/80 dark:bg-muted/25",
                    isOpen2 && "ring-2 ring-primary/25",
                  )}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-base font-semibold leading-snug text-foreground">
                        {t("verified.levels.card2Title")}
                      </p>
                      <span className="inline-flex items-center rounded-md border border-border bg-muted px-2 py-0.5 text-sm font-semibold text-muted-foreground">
                        {t("verified.levels.badgeAuto")}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      <InlineCodeText text={t("verified.levels.card2How")} />
                    </p>
                    <div className="border-t border-border/70 pt-2.5">
                      <p
                        className={cn(
                          "text-sm font-semibold leading-relaxed",
                          assisted?.passed
                            ? "text-warning"
                            : "text-foreground",
                        )}
                      >
                        {strictPassed && (!assisted || !assisted.passed || assisted.exploration_retained_stage1)
                          ? t("verified.levels.notNeededPassed1")
                          : !assisted?.attempted
                            ? t("verified.assisted.dualStep2NotExecutable")
                            : assisted.passed
                              ? t("verified.assisted.dualStep2Passed", {
                                  count: String(assisted.adjustments?.length ?? 1),
                                })
                              : assisted.gates?.runs
                                ? t("verified.assisted.dualStep2StoppedOutput", {
                                    count: String(assisted.adjustments?.length ?? 1),
                                  })
                                : assisted.gates?.installs
                                  ? t("verified.assisted.dualStep2StoppedRun", {
                                      count: String(assisted.adjustments?.length ?? 1),
                                    })
                                  : t("verified.assisted.dualStep2StoppedInstall", {
                                      count: String(assisted.adjustments?.length ?? 1),
                                    })}
                      </p>
                    </div>
                  </div>
                  {(assisted?.attempted || assisted?.evaluated) && (
                    <a
                      href="#verified-assisted-run"
                      onClick={() => openVerificationLevel(2)}
                      className={cn(
                        "mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline",
                        isOpen2 ? "text-foreground/80" : "text-primary",
                      )}
                    >
                      <span>
                        {isOpen2
                          ? t("verified.levels.showingBelow")
                          : assisted?.attempted
                            ? t("verified.levels.openLevel2")
                            : t("verified.levels.openLevel2Paused")}
                      </span>
                      <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </a>
                  )}
                </div>

                {/* Stage 3: Manual Verification by STRhub (custom recipe / fixes allowed) */}
                <div
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-4 text-sm transition-colors",
                    hasExactManual
                      ? manualPassed
                        ? "border-success/35 bg-success/5 dark:bg-success/10"
                        : "border-destructive/35 bg-destructive/5 dark:bg-destructive/10"
                      : "border-dashed border-border bg-muted/20",
                    isOpen3 && "ring-2 ring-primary/25",
                  )}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-base font-semibold leading-snug text-foreground">
                        {t("verified.levels.card3Title")}
                      </p>
                      <span className="inline-flex items-center rounded-md border border-border bg-muted px-2 py-0.5 text-sm font-semibold text-muted-foreground">
                        {manualCompanion && manualPatched
                          ? t("verified.levels.badgeManualPatch")
                          : t("verified.levels.badgeManual")}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {t("verified.levels.card3How")}
                    </p>
                    <div className="border-t border-border/70 pt-2.5 space-y-1.5">
                      <p
                        className={cn(
                          "text-sm font-semibold leading-relaxed",
                          hasExactManual && manualPassed
                            ? "text-success"
                            : hasExactManual
                              ? "text-destructive"
                              : "text-muted-foreground",
                        )}
                      >
                        {hasExactManual
                          ? manualPassed
                            ? t("verified.levels.step3Passed")
                            : t("verified.levels.step3FailedPatch")
                          : priorManual
                            ? t("verified.levels.priorManualNote", {
                                sha: priorManual.sha.slice(0, 7),
                                datePart: priorManual.generated
                                  ? t("verified.levels.priorManualOnDate", {
                                      date: formatDate(priorManual.generated, language),
                                    })
                                  : "",
                              })
                            : strictPassed || assisted?.passed
                              ? t("verified.levels.notNeededAuto")
                              : t("verified.levels.step3Pending")}
                      </p>
                      {!hasExactManual && priorManual && (
                        <Link
                          href={priorManual.href}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                        >
                          <span>
                            {t("verified.levels.openPriorManual", {
                              sha: priorManual.sha.slice(0, 7),
                            })}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        </Link>
                      )}
                    </div>
                  </div>
                  {manualCompanion ? (
                    <a
                      href="#verified-manual-run"
                      onClick={() => openVerificationLevel(3)}
                      className={cn(
                        "mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline",
                        isOpen3 ? "text-foreground/80" : "text-primary",
                      )}
                    >
                      <span>
                        {isOpen3
                          ? t("verified.levels.showingBelow")
                          : t("verified.levels.openLevel3")}
                      </span>
                      <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </a>
                  ) : exactManual ? (
                    <Link
                      href={exactManual.href}
                      className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                    >
                      <span>{t("verified.levels.openPublishedManual")}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </Link>
                  ) : !strictPassed && !assisted?.passed && hasNextSteps ? (
                    <a
                      href="#verified-next-steps"
                      className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                    >
                      <span>{t("verified.levels.requestLevel3")}</span>
                      <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="mt-4 rounded-xl border border-border bg-muted/35 p-4 text-sm leading-relaxed">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <div className="space-y-1.5">
              <p className="text-muted-foreground">
                <strong className="font-semibold text-foreground">
                  {t("verified.levels.noForcingTitle")}
                </strong>{" "}
                <InlineCodeText text={t("verified.levels.noForcingBody")} />
              </p>
              <Link
                href={GUIDE_URL}
                className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
              >
                <span>{t("verified.levels.requirementsLink")}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
