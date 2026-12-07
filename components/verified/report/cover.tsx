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
import { AlertTriangle, ArrowRight, Check, ClipboardCheck, Copy, ExternalLink, FileDown, ShieldCheck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/language-context";
import type { VerifiedCertificate, VerifiedReport } from "@/types/verified";
import { TONE, type BadgeDisplay } from "@/lib/verified/badge";
import { classifyManual } from "@/lib/verified/status-summary";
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
} from "./level-accordion";

export function describeStep1Outcome(
  report: VerifiedReport,
  t: (key: string, vars?: Record<string, string>) => string,
): string {
  const gates = report.gates ?? {};
  const code = report.verdict?.code;
  const step1Code = report.step1?.code;
  const passed = code === "runs" || Boolean(gates.runs && gates.io);

  if (passed) {
    return t("verified.assisted.dualStep1Passed");
  }
  if (
    code === "out_of_scope" ||
    step1Code === "ours" ||
    report.verdict?.basis === "strhub_infra" ||
    report.verdict?.basis === "scope" ||
    report.verdict?.basis === "strhub"
  ) {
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
  const upstreamNote = !up
    ? ""
    : up.repo_exists === false
      ? t("verified.upstream.repoGone")
      : up.ref_exists === false
        ? t("verified.upstream.refGone")
        : (up.behind_by ?? 0) > 0
          ? t("verified.upstream.behind", {
              n: String(up.behind_by),
              branch: up.default_branch ?? "",
            })
          : "";
  const refIsFinding = up?.ref_exists === false || up?.repo_exists === false;

  const envAndDataValue = [report.environment?.os?.join(", "), datasetsLabel]
    .filter(Boolean)
    .join(" · ");

  const rows: KvRow[] = [
    { label: t("verified.certificate.cover.date"), value: formatDate(report.generated, language) },
    ...(repo
      ? [
          {
            label: t("verified.certificate.cover.repository"),
            value: (
              <a
                href={repo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 break-all font-medium text-primary hover:underline"
              >
                <span>{repo}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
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
          {upstreamNote && (
            <p className={cn("text-xs", refIsFinding ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
              {upstreamNote}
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
                  {copiedTrial ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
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
        headerTheme === "teal" && "border-t-teal-600",
        headerTheme === "amber" && "border-t-amber-500",
        headerTheme === "red" && "border-t-red-500",
        headerTheme === "slate" && "border-t-slate-400 dark:border-t-slate-500",
      )}
    >
      {/* Top prominent institutional banner + document actions */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 sm:px-6",
          headerTheme === "teal" &&
            "border-teal-200/70 bg-teal-50/60 text-teal-950 dark:border-teal-800/50 dark:bg-teal-950/30 dark:text-teal-100",
          headerTheme === "amber" &&
            "border-amber-200/80 bg-amber-50/70 text-amber-950 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-100",
          headerTheme === "red" &&
            "border-red-200/80 bg-red-50/80 text-red-950 dark:border-red-800/50 dark:bg-red-950/35 dark:text-red-200",
          headerTheme === "slate" &&
            "border-border bg-muted/55 text-foreground dark:bg-slate-900/60",
        )}
      >
        <div className="inline-flex items-center gap-2.5">
          {isManual ? (
            <ClipboardCheck
              className={cn(
                "h-5 w-5 shrink-0",
                headerTheme === "red"
                  ? "text-red-700 dark:text-red-400"
                  : "text-teal-700 dark:text-teal-400",
              )}
              aria-hidden
            />
          ) : (
            <ShieldCheck
              className={cn(
                "h-5 w-5 shrink-0",
                headerTheme === "teal" && "text-teal-700 dark:text-teal-400",
                headerTheme === "amber" && "text-amber-700 dark:text-amber-400",
                headerTheme === "red" && "text-red-700 dark:text-red-400",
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
                "inline-flex items-center gap-1.5 rounded-md border bg-background/95 px-3 py-1.5 text-xs sm:text-sm font-semibold shadow-sm transition-colors",
                headerTheme === "teal"
                  ? "border-teal-600/55 text-teal-800 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/60"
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
              <span className="ml-2.5 align-middle text-xl sm:text-2xl font-semibold text-muted-foreground">
                {report.tool.version}
              </span>
            )}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {isManual && selfManual ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-sm font-bold tabular-nums",
                  selfManual.kind === "fail"
                    ? "border-red-600/45 bg-red-50 text-red-900 dark:border-red-500/45 dark:bg-red-950/50 dark:text-red-200"
                    : "border-teal-600/45 bg-teal-50 text-teal-900 dark:border-teal-500/45 dark:bg-teal-950/50 dark:text-teal-200",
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
                {(report.verdict?.code === "runs" || Boolean(report.gates?.runs && report.gates?.io)) &&
                  (report.output_verification?.content_verified === false ||
                    report.verdict?.content_verified === false ||
                    report.gates?.content === false) && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-50/80 px-2.5 py-0.5 text-xs font-semibold text-amber-950 dark:border-amber-600/50 dark:bg-amber-950/40 dark:text-amber-200">
                      <AlertTriangle className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
                      {t("verified.content.unverifiedBadge")}
                    </span>
                  )}
              </>
            )}
          </div>
        </div>
        <KvTable rows={rows} labelWidth="11.5rem" />

      {!isManual &&
        (report.assisted_run?.attempted ||
          report.assisted_run?.evaluated ||
          Boolean(manualCompanion) ||
          Boolean(exactManual) ||
          Boolean(priorManual)) && (() => {
          const strictPassed =
            report.verdict?.code === "runs" ||
            Boolean(report.gates?.runs && report.gates?.io);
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

          return (
            <div className="mt-5 border-t pt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("verified.levels.progressionTitle")}
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {/* Level 1: Literal from repository */}
                <div
                  className={cn(
                    "flex flex-col justify-between rounded-md border p-3.5 text-sm",
                    strictPassed
                      ? "border-emerald-600/45 bg-emerald-50/55 dark:border-emerald-500/45 dark:bg-emerald-950/25"
                      : "bg-muted/30",
                  )}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {t("verified.levels.card1Title")}
                    </p>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("verified.levels.scope1")}
                    </p>
                    <p
                      className={cn(
                        "pt-0.5 text-sm font-normal leading-relaxed",
                        strictPassed
                          ? "text-emerald-900 dark:text-emerald-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {describeStep1Outcome(report, t)}
                    </p>
                  </div>
                  <a
                    href="#verified-literal-run"
                    onClick={() => openVerificationLevel(1)}
                    className="mt-2.5 inline-block text-xs font-semibold text-primary hover:underline"
                  >
                    {t("verified.levels.openLevel1")}
                  </a>
                </div>

                {/* Level 2: Automated with standard adjustments (repo untouched) */}
                <div
                  className={cn(
                    "flex flex-col justify-between rounded-md border p-3.5 text-sm",
                    assisted?.passed
                      ? "border-amber-500/45 bg-amber-50/60 dark:border-amber-600/50 dark:bg-amber-950/25"
                      : "bg-muted/30",
                  )}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {t("verified.levels.card2Title")}
                    </p>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("verified.levels.scope2")}
                    </p>
                    <p
                      className={cn(
                        "pt-0.5 text-sm font-normal leading-relaxed",
                        assisted?.passed
                          ? "text-amber-900 dark:text-amber-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {strictPassed && !assisted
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
                  {(assisted?.attempted || assisted?.evaluated) && (
                    <a
                      href="#verified-assisted-run"
                      onClick={() => openVerificationLevel(2)}
                      className="mt-2.5 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      {t("verified.levels.openLevel2")}
                    </a>
                  )}
                </div>

                {/* Level 3: Manual Verification by STRhub (custom recipe / fixes allowed) */}
                <div
                  className={cn(
                    "flex flex-col justify-between rounded-md border p-3.5 text-sm",
                    hasExactManual
                      ? manualPassed
                        ? "border-teal-600/45 bg-teal-50/60 dark:border-teal-500/45 dark:bg-teal-950/25"
                        : "border-red-500/45 bg-red-50/60 dark:border-red-600/50 dark:bg-red-950/25"
                      : "border-dashed bg-muted/20",
                  )}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {t("verified.levels.card3Title")}
                    </p>
                    <p className="text-xs font-medium text-muted-foreground">
                      {manualCompanion
                        ? manualPatched
                          ? t("verified.levels.scope3Patch")
                          : t("verified.levels.scope3Env")
                        : exactManual
                          ? t("verified.levels.scope3Env")
                          : t("verified.levels.scope3Pending")}
                    </p>
                    <p
                      className={cn(
                        "pt-0.5 text-sm font-normal leading-relaxed",
                        hasExactManual && manualPassed
                          ? "text-teal-900 dark:text-teal-300"
                          : hasExactManual
                            ? "text-red-900 dark:text-red-300"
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
                        className="inline-flex items-center gap-1 pt-0.5 text-xs font-semibold text-teal-800 hover:underline dark:text-teal-300"
                      >
                        <span>
                          {t("verified.levels.openPriorManual", {
                            sha: priorManual.sha.slice(0, 7),
                          })}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0" aria-hidden />
                      </Link>
                    )}
                  </div>
                  {manualCompanion ? (
                    <a
                      href="#verified-manual-run"
                      onClick={() => openVerificationLevel(3)}
                      className="mt-2.5 inline-block text-xs font-semibold text-teal-800 hover:underline dark:text-teal-300"
                    >
                      {t("verified.levels.openLevel3")}
                    </a>
                  ) : exactManual ? (
                    <Link
                      href={exactManual.href}
                      className="mt-2.5 inline-block text-xs font-semibold text-teal-800 hover:underline dark:text-teal-300"
                    >
                      {t("verified.levels.openPublishedManual")}
                    </Link>
                  ) : !strictPassed && !assisted?.passed && hasNextSteps ? (
                    <a
                      href="#verified-next-steps"
                      className="mt-2.5 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      {t("verified.levels.requestLevel3")}
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="mt-4 border-t pt-3">
          <Link
            href={GUIDE_URL}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-primary hover:underline"
          >
            <span>{t("verified.levels.requirementsLink")}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}
