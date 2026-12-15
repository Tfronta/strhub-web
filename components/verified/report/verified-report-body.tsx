"use client";

/**
 * One report, two pages, laid out as the certificate is.
 *
 * The PDF is easy to read because its structure is fixed and numbered: a
 * cover with the commit in full, an executive summary in a table, the gates,
 * the causes, the command, then the context, and the closing lists and the
 * conclusion in their own boxes. The page follows that order with the same
 * words (the `certificate` block the engine writes), in two chapters: first
 * the tool as it is in its repository, then what STRhub had to do to run it,
 * which never changes the label.
 *
 * The catalogue entry and the trial slot in what only they have: a trial
 * its verdict block with the ways out (in chapter one) and its recipe (under
 * the metadata); a published page its history and the note. A page that IS
 * a run of STRhub's recipe opens with chapter two and shows the run in full.
 */
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Diamond, Terminal } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import {
  type VerifiedInstrument,
  type VerifiedReport,
} from "@/types/verified";
import type { TrialRole } from "@/lib/verified/trial";
import { shaMatches, type PriorManualMatch } from "@/lib/verified/existing-match";
import { normalizeTrialReport } from "@/lib/verified/report-contract";
import { hasReportedErrors } from "@/lib/verified/diagnostics";
import { badgeFor, hasUndeterminedInputGap, isStrictRuns, unifiedReportBadge } from "@/lib/verified/badge";
import { classifyManual } from "@/lib/verified/status-summary";
import { anyRunExecuted, blockedBeforeInstall, blockedGateOf, documentedRunExecuted } from "@/lib/verified/gate-state";
import {
  certificateOf,
  effectiveNeededBeyondRepo,
  localizeCaveatItem,
  localizeRecommendationItem,
} from "@/lib/verified/certificate";
import { summarizeDatasets } from "@/lib/verified/dataset-provenance";
import { terminalOutputSummary } from "@/lib/verified/output-evidence";
import { Cover, describeStep1Outcome } from "./cover";
import { Section, BoxedList, ConclusionBox, HeadedProvider, sectionCounter } from "./certificate";
import { HumanConclusionCard, type ExistingManualSummary } from "./human-conclusion";
import { ResultInterpretationCard } from "./result-interpretation";
import { ConstructiveFeedbackCard } from "./constructive-feedback-card";
import { GatesLadder, type ExtraGateRow } from "./gates";
import { RecordedTerminal, type ReportLog } from "./terminal";
import { WhatWasVerified, VerificationMatrix, VerificationData } from "./verification";
import { OutputContent } from "./output";
import {
  BuildFailedCard,
  AutoDiagnostics,
  actionableDiagnostics,
  ManualOffer,
  ReadmeCheck,
  deriveReadmeCheck,
  BulletCard,
  AuthorKnownIssues,
} from "./findings";
import { DisputeCard } from "./closing";
import { VersionHistory, OlderVersionNotice, RetiredNotice, rowHref } from "./history";
import { AsItIsOpening } from "./verdict";
import { InlineCodeText, normalizeRecommendationText } from "./inline-code";
import {
  ManualExecutionContext,
  ManualReproSteps,
  ManualSuggestions,
  NotDocumentedNotice,
} from "./instrument";
import { AssistedVerificationSection } from "./assisted-section";
import { PlatformSelectorCard } from "./platform-selector-card";
import {
  hasManualCodePatch,
  LevelAccordionItem,
  ManualLevelBody,
  type ManualCompanionData,
  type VerificationLevelNumber,
} from "./level-accordion";
import { TechnicalAnnex } from "./technical-annex";
import { documentedOf, newestOfKind, type HistoryRow } from "@/lib/verified/history";
import { GUIDE_URL } from "@/lib/verified/step1";

export type { ReportLog, ExtraGateRow };

const SITE = "https://strhub.app";

function toolDisplayName(report: VerifiedReport): string {
  if (report.source?.repo) {
    const last = report.source.repo.replace(/\/+$/, "").split("/").pop();
    if (last) return last;
  }
  return report.tool.name;
}

export function VerifiedReportBody({
  report,
  slug,
  staticPageUrl,
  pdfUrl,
  jsonUrl,
  ciRunUrl,
  trialUrl,
  logs,
  buildLogHref,
  extraGateRows,
  backLink = true,
  afterHeader,
  afterAssisted,
  manualCompanion,
  existingManualSummary,
  priorManual,
  trialRole,
  afterSource,
  strictDockerfile,
  repoDockerfile,
  history,
  instrument,
  note,
}: {
  report: VerifiedReport;
  slug: string;
  /** The self-contained HTML report, if there is one to link. */
  staticPageUrl?: string;
  pdfUrl?: string;
  jsonUrl?: string;
  /** Live or report CI workflow run URL. */
  ciRunUrl?: string;
  /** Shareable trial page URL when not published to the catalogue. */
  trialUrl?: string;
  logs: ReportLog[];
  buildLogHref?: string;
  extraGateRows?: ExtraGateRow[];
  backLink?: boolean;
  /** A trial's verdict opening inside chapter one. */
  afterHeader?: ReactNode;
  /** Follow-up options rendered after both automatic tracks complete. */
  afterAssisted?: ReactNode;
  /** Full manual verification companion report for inline Level 3 presentation. */
  manualCompanion?: ManualCompanionData | null;
  /** Separate summary of an existing published manual verification on this exact commit (shown only in Conclusion on trials). */
  existingManualSummary?: ExistingManualSummary | null;
  /** Published manual verification on an earlier commit of the same repository, when current commit has none. */
  priorManual?: PriorManualMatch | null;
  /** Active trial role when rendered inside a trial page. */
  trialRole?: TrialRole;
  /** Legacy optional slot after metadata (omitted when installBlocked). */
  afterSource?: ReactNode;
  /** Evaluator Dockerfile for Run 1, shown in the Technical Annex. */
  strictDockerfile?: string;
  repoDockerfile?: boolean;
  /**
   * A published tool's history: every commit verified, and which one this
   * page is. A trial has none — it is published nowhere.
   */
  history?: { rows: HistoryRow[]; current: HistoryRow };
  /**
   * Which instrument this published run is. A trial passes none: its
   * recipe may be anybody's, and the page then says nothing about it.
   */
  instrument?: VerifiedInstrument;
  /**
   * On a documented page, the run of STRhub's own recipe for the same tool:
   * chapter two, under the documented result.
   */
  note?: { row: HistoryRow; report: VerifiedReport };
}) {
  const { t, language } = useLanguage();
  report = normalizeTrialReport(report);
  const normalizedNote = note
    ? { ...note, report: normalizeTrialReport(note.report) }
    : undefined;
  const validNote =
    normalizedNote &&
    normalizedNote.report.contract_validation?.valid !== false &&
    normalizedNote.row.contract_valid !== false
      ? normalizedNote
      : undefined;
  const normalizedManualCompanionProp = manualCompanion
    ? (() => {
        const norm = normalizeTrialReport(manualCompanion.report);
        return norm.contract_validation?.valid === false
          ? null
          : { ...manualCompanion, report: norm };
      })()
    : null;
  // The label is the first thing a reviewer sees, and one rule writes it
  // everywhere (lib/verified/badge.ts): the result as it is in the
  // repository, in words, exactly as the engine's badge and certificate do.
  const level = badgeFor(
    {
      contract_valid: report.contract_validation?.valid,
      level: report.level,
      verdict: report.verdict?.code,
      errors_reported: hasReportedErrors(report.diagnostics),
      instrument,
      assisted_runs: Boolean(report.assisted_run?.passed),
    },
    t,
  );
  const strictLogs = logs.filter((l) => !l.leg.startsWith("assisted-"));
  const assistedLogs = logs.filter((l) => l.leg.startsWith("assisted-"));
  const certificate = certificateOf(report, level.label, t, language);
  const installBlocked = blockedBeforeInstall(report);
  const blockedGate = blockedGateOf(report);
  const data = summarizeDatasets(report, slug);
  const isStrhubRun =
    instrument === "curated" ||
    report.instrument === "curated" ||
    report.environment?.source === "prepared" ||
    Boolean(report.preparation);
  const permalink = history ? `${SITE}${rowHref(history.current)}` : undefined;
  const passedRun = isStrictRuns(report);
  const actionableIssues = actionableDiagnostics(report.diagnostics, passedRun);
  const preferredLog = report.gates.installs === false ? "build" :
    report.datasets?.some((dataset) => dataset.leg === "own" && dataset.available) ? "own" : "external";
  const contentUnverifiedRun =
    passedRun &&
    (report.output_verification?.content_verified === false ||
      report.verdict?.content_verified === false ||
      report.gates?.content === false);
  const hasOutputSection = Boolean(
    report.content_detail?.outputs?.[0]?.stats ||
      report.io_detail?.outputs?.[0] ||
      report.output_preview ||
      contentUnverifiedRun,
  );
  const hasShippedRegionsEvidence = Boolean(
    report.evidence?.some(
      (ev) =>
        ev.claim === "example_data" &&
        /\.(?:bed|bed\.gz|config|json)$/i.test(ev.path ?? ""),
    ),
  );
  const baseRecommendations = (report.recommendations ?? [])
    .filter((rec) => {
      if (!hasShippedRegionsEvidence) return true;
      const code =
        typeof rec === "object" && rec !== null && "code" in rec
          ? String((rec as { code?: string }).code ?? "")
          : "";
      const rawTxt = normalizeRecommendationText(rec).toLowerCase();
      return (
        code !== "ship_regions_catalog" &&
        !rawTxt.includes("target-regions or variant-catalog file")
      );
    })
    .map(normalizeRecommendationText)
    .filter(Boolean);
  const hasOwnRunnableExample = Boolean(
    report.datasets?.some((d) => (d.leg === "example" || d.leg === "own") && d.available),
  );
  const usedExternalSample = Boolean(
    report.needed_beyond_repo?.some((n) =>
      n.toLowerCase().includes("no sample from the repository was used"),
    ),
  );
  const hasExampleTipRaw = baseRecommendations.some(
    (r) => r.toLowerCase().includes("example input") || r.toLowerCase().includes("sample input"),
  );
  const normalizedRecommendations = [
    ...baseRecommendations.map((item) => localizeRecommendationItem(item, t)),
    ...(passedRun &&
    report.verdict?.basis !== "example" &&
    !hasExampleTipRaw &&
    (!hasOwnRunnableExample || usedExternalSample || report.repo_test_data?.present === false)
      ? [t("verified.engineText.recommendations.noExampleInputPassed")]
      : []),
  ];
  const effectiveReadmeCheck = deriveReadmeCheck(report);
  const terminalOutput =
    passedRun || isStrhubRun
      ? terminalOutputSummary(
          report.io_detail?.outputs?.[0],
          report.content_detail?.outputs?.[0]?.stats,
          report.content_detail?.outputs?.[0]?.resolved,
        )
      : null;
  const assistedTerminalOutput = report.assisted_run?.passed
    ? terminalOutputSummary(
        report.assisted_run?.io_detail?.outputs?.[0],
        report.assisted_run?.content_detail?.outputs?.[0]?.stats,
        report.assisted_run?.content_detail?.outputs?.[0]?.resolved,
      )
    : null;
  const hasRun1Annex = Boolean(
    (!installBlocked &&
      (report.run?.cmd ||
        report.run?.effective_cmd ||
        strictDockerfile ||
        repoDockerfile)) ||
      strictLogs.length > 0,
  );
  const preferredAssistedLeg =
    report.assisted_run?.gates?.installs === false
      ? "assisted-build"
      : "assisted-external";
  const activeInterpretationLogHref = report.assisted_run?.attempted
    ? (assistedLogs.find((l) => l.leg === preferredAssistedLeg) ?? assistedLogs[0])?.href
    : !installBlocked
      ? (strictLogs.find((l) => l.leg === preferredLog) ?? strictLogs[0])?.href
      : undefined;
  const activeConstructiveBuildLogHref = report.assisted_run?.attempted
    ? assistedLogs.find((l) => l.leg === "assisted-build")?.href
    : !installBlocked
      ? strictLogs.find((l) => l.leg === "build")?.href
      : undefined;
  const activeConstructiveRunLogHref = report.assisted_run?.attempted
    ? assistedLogs.find((l) => l.leg === "assisted-external")?.href
    : !installBlocked
      ? (strictLogs.find((l) => l.leg === "own" || l.leg === "external") ?? undefined)?.href
      : undefined;
  const outputSectionHref = hasOutputSection ? "#verified-output-content" : undefined;
  const reportSha = report.source.ref_resolved ?? report.source.ref ?? "";
  const noteMatchesCurrentSha = Boolean(
    validNote && reportSha && validNote.row.sha && shaMatches(validNote.row.sha, reportSha),
  );
  const effectiveManualCompanion: ManualCompanionData | null =
    normalizedManualCompanionProp ??
    (validNote && noteMatchesCurrentSha
      ? {
          report: validNote.report,
          href: rowHref(validNote.row),
          pdfUrl: validNote.row.pdf
            ? `https://raw.githubusercontent.com/Tfronta/strhub-verified-next/gh-pages/${validNote.row.pdf.replace(/^\/+/, "")}`
            : undefined,
          baseUrl: validNote.row.report
            ? (() => {
                const p = validNote.row.report.replace(/^\/+/, "");
                return p.includes("/")
                  ? `https://raw.githubusercontent.com/Tfronta/strhub-verified-next/gh-pages/${p.replace(/\/[^/]+$/, "")}`
                  : "https://raw.githubusercontent.com/Tfronta/strhub-verified-next/gh-pages";
              })()
            : undefined,
        }
      : null);
  const companionManualSummary = effectiveManualCompanion
    ? classifyManual({
        level: effectiveManualCompanion.report.level,
        verdict: effectiveManualCompanion.report.verdict?.code,
        instrument: "curated",
      })
    : null;
  const companionManualPassed =
    companionManualSummary?.kind === "pass" ||
    companionManualSummary?.kind === "pass_errors";
  const exactManualApproved = Boolean(
    (effectiveManualCompanion && companionManualPassed) ||
      existingManualSummary?.passed,
  );
  const publishedManualHref =
    effectiveManualCompanion?.href ?? existingManualSummary?.href;

  const effectivePriorManual: PriorManualMatch | null = (() => {
    if (effectiveManualCompanion || existingManualSummary) return null;
    if (priorManual) return priorManual;
    const candidateRows: HistoryRow[] = [
      ...(history?.rows ?? []),
      ...(validNote && !noteMatchesCurrentSha ? [validNote.row] : []),
    ];
    const otherCurated = candidateRows.filter(
      (r) =>
        !r.retired &&
        r.contract_valid !== false &&
        r.instrument === "curated" &&
        Boolean(r.sha) &&
        (!reportSha || !shaMatches(r.sha, reportSha)),
    );
    if (otherCurated.length === 0) return null;
    const scored = otherCurated.map((row) => {
      const m = classifyManual({
        level: row.level,
        verdict: row.verdict,
        errors_reported: row.errors_reported,
        instrument: "curated",
      });
      return {
        row,
        passed: m?.kind === "pass" || m?.kind === "pass_errors",
      };
    });
    const best = scored.find((s) => s.passed) ?? scored[0];
    if (!best || !best.row.sha) return null;
    return {
      slug: best.row.slug,
      sha: best.row.sha,
      generated: best.row.generated ?? null,
      version: best.row.version ?? null,
      passed: best.passed,
      href: rowHref(best.row),
    };
  })();

  const coverBadge = unifiedReportBadge(
    report,
    effectiveManualCompanion?.report,
    hasReportedErrors(report.diagnostics),
    t,
  );
  const hasNextSteps = Boolean(
    !passedRun &&
      !report.assisted_run?.passed &&
      (afterAssisted || report.manual_verification?.eligible || exactManualApproved),
  );

  // Open ONLY the furthest/most actionable verification level by default so the
  // reader sees the concrete outcome first without scrolling through 3 open reports.
  const initialOpenLevel: VerificationLevelNumber = passedRun
    ? 1
    : report.assisted_run?.passed
      ? 2
      : effectiveManualCompanion
        ? 3
        : report.assisted_run?.attempted
          ? 2
          : 1;

  const [openLevels, setOpenLevels] = useState<Record<VerificationLevelNumber, boolean>>({
    1: initialOpenLevel === 1,
    2: initialOpenLevel === 2,
    3: initialOpenLevel === 3,
  });

  // Sync default open level when `effectiveManualCompanion` arrives asynchronously (e.g. trial poll)
  useEffect(() => {
    if (effectiveManualCompanion && !passedRun && !report.assisted_run?.passed) {
      setOpenLevels({ 1: false, 2: false, 3: true });
    }
  }, [Boolean(effectiveManualCompanion), passedRun, Boolean(report.assisted_run?.passed)]);

  useEffect(() => {
    function syncFromHash() {
      if (typeof window === "undefined") return;
      const h = window.location.hash;
      if (h === "#verified-literal-run") {
        setOpenLevels((prev) => ({ ...prev, 1: true }));
      } else if (h === "#verified-assisted-run") {
        setOpenLevels((prev) => ({ ...prev, 2: true }));
      } else if (h === "#verified-manual-run") {
        setOpenLevels((prev) => ({ ...prev, 3: true }));
      }
    }
    function onOpenLevel(ev: Event) {
      const custom = ev as CustomEvent<{ level?: VerificationLevelNumber }>;
      const lv = custom.detail?.level;
      if (lv === 1 || lv === 2 || lv === 3) {
        setOpenLevels((prev) => ({ ...prev, [lv]: true }));
      }
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("strhub:open-level", onOpenLevel);
    return () => {
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("strhub:open-level", onOpenLevel);
    };
  }, []);

  const next = sectionCounter();

  const ranBundledExample =
    (report.verdict?.basis === "example" && report.verdict?.code === "runs") ||
    (report.assisted_run?.execution_basis === "example" && report.assisted_run?.passed);

  const datasetsLabel = data.provenance.length
    ? data.provenance
        .map((p) => {
          const k = `verified.data.provenance.${p.type}.name`;
          return t(k) !== k ? t(k) : p.name;
        })
        .join("; ")
    : ranBundledExample
      ? t("verified.matrix.own")
      : undefined;

  const localizedNeeded = effectiveNeededBeyondRepo(report, t);
  const localizedCaveats = report.caveats?.items?.map((item) =>
    localizeCaveatItem(item, t),
  );

  function openAnnex() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("strhub:open-annex"));
    }
  }

  if (report.contract_validation?.valid === false) {
    return (
      <section className="container mx-auto max-w-4xl px-4 py-8" role="alert">
        <h1 className="text-xl font-semibold">{t("verified.contract.invalid")}</h1>
        <p className="mt-3">{t("verified.contract.explanation")}</p>
        <ul className="mt-3 list-disc pl-5">
          {report.contract_validation.issues.map((issue, i) => <li key={i}>{issue}</li>)}
        </ul>
        <nav className="mt-4 flex flex-wrap gap-4" aria-label="Evidence">
          {jsonUrl && <a className="underline" href={jsonUrl}>JSON</a>}
          {logs.map((log) => <a className="underline" href={log.href} key={log.leg}>{log.label}</a>)}
        </nav>
      </section>
    );
  }

  return (
    <div className="flex flex-col min-h-[60vh]">
      <div className="container mx-auto px-4 py-8 flex-1 max-w-4xl">
        {backLink && (
          <Link href="/verified" className="inline-flex items-center gap-1.5 text-base text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> {t("verified.backToList")}
          </Link>
        )}

        <Cover
          report={report}
          certificate={certificate}
          level={coverBadge}
          panel={data.panel}
          title={toolDisplayName(report)}
          slug={slug}
          datasetsLabel={datasetsLabel}
          permalink={permalink}
          trialUrl={trialUrl}
          pdfUrl={pdfUrl}
          isManualRun={isStrhubRun}
          manualCompanion={effectiveManualCompanion}
          exactManual={existingManualSummary}
          priorManual={effectivePriorManual}
          hasNextSteps={hasNextSteps && !exactManualApproved}
          openLevels={openLevels}
        />

        {history?.current.retired && <RetiredNotice row={history.current} />}

        {/* On a standalone manual report, link cleanly to the automated run. */}
        {isStrhubRun && (
          <NotDocumentedNotice documented={history ? documentedOf(history.rows, slug) : undefined} />
        )}

        {/* An older commit, read out of its place in the history, is the one
            thing this page must not let a reader take for the current one. */}
        {history && !history.current.isNewest && (() => {
          const newest = newestOfKind(history.rows, history.current);
          return newest && newest !== history.current
            ? <OlderVersionNotice current={history.current} newest={newest} />
            : null;
        })()}

        {/* Standalone Manual Verification report: unified visual structure matching
            Automatic reports (1. Upstream execution + gates + terminal ->
            2. Output content -> 3. Verification data -> 4. Step-by-step setup ->
            5. Author suggestions -> 6. Scope & limitations -> 7. Conclusion). */}
        {isStrhubRun ? (
          <>
            <Section n={next()} title={t("verified.strhubDid.sectionExecutionTitle")}>
              <ManualExecutionContext run={report} />
              <GatesLadder gates={report.gates} extraRows={extraGateRows} hideHowToRead />
              <RecordedTerminal
                logs={logs}
                preferredLeg={preferredLog}
                preflight={false}
                outputSummary={terminalOutput}
                outputSectionHref={outputSectionHref}
              />
            </Section>

            {hasOutputSection && (
              <div id="verified-output-content" className="scroll-mt-20">
                <Section n={next()} title={t("verified.content.heading")}>
                  <OutputContent
                    stats={report.content_detail?.outputs?.[0]?.stats}
                    io={report.io_detail?.outputs?.[0]}
                    contentResolved={report.content_detail?.outputs?.[0]?.resolved}
                    panelLoci={data.provenance.length === 1 ? data.provenance[0].loci : undefined}
                    outputVerification={report.output_verification}
                    verdict={report.verdict}
                    gates={report.gates}
                    outputPreview={report.output_preview}
                    sliceScopeNote={report.slice_scope_note}
                  />
                </Section>
              </div>
            )}

            {(data.provenance.length > 0 || data.hasStrhubFixture) && (
              <Section n={next()} title={t("verified.data.heading")}>
                <VerificationData
                  provenance={data.provenance}
                  hasStrhubFixture={data.hasStrhubFixture}
                  installsPassed={Boolean(report.gates?.installs)}
                  runExecuted={anyRunExecuted(report)}
                />
              </Section>
            )}

            {(report.preparation?.steps?.length ||
              report.preparation?.run_cmd ||
              report.preparation?.pr_url ||
              report.preparation?.fork_url ||
              report.preparation?.guide_url ||
              report.recipe?.workarounds?.length) && (
              <Section
                n={next()}
                title={
                  passedRun && !report.preparation?.pr_url && !report.preparation?.fork_url
                    ? t("verified.strhubDid.sectionStepsPassTitle")
                    : t("verified.strhubDid.sectionStepsTitle")
                }
              >
                <ManualReproSteps run={report} />
              </Section>
            )}

            {(normalizedRecommendations.length > 0 || report.preparation?.why?.length) && (
              <Section n={next()} title={t("verified.strhubDid.sectionSuggestionsTitle")}>
                <ManualSuggestions run={report} />
              </Section>
            )}

            <Section n={next()} title={t("verified.certificate.section.scope")}>
              <WhatWasVerified gates={report.gates} verdictCode={report.verdict?.code} />
              <BoxedList
                lead={t("verified.certificate.text.scopeManual")}
                items={certificate.limitations}
                footer={certificate.scope.disclaimer}
              />
              <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                <p>
                  <Link
                    href="/verified/how-to-read#manual"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    {t("verified.strhubDid.howToReadManualLink")}
                  </Link>
                </p>
              </div>
            </Section>

            <Section n={next()} title={t("verified.certificate.section.conclusion")}>
              <HumanConclusionCard report={report} isManualRun />
              {certificate.conclusion.length > 0 && (
                <details className="mt-4 rounded-md border bg-muted/25 p-3.5 text-sm">
                  <summary className="cursor-pointer font-medium text-muted-foreground hover:text-foreground">
                    {t("verified.annex.gateFindingsHeading")}
                  </summary>
                  <ConclusionBox items={certificate.conclusion} />
                </details>
              )}
            </Section>

            {permalink && staticPageUrl && <DisputeCard report={report} slug={slug} staticPageUrl={staticPageUrl} />}
          </>
        ) : (
          <>
            {/* Collapsible 3-Level Verification Accordion:
                Level 1: Automated literally as documented (0 changes)
                Level 2: Automated with standard setup adjustments (0 files modified)
                Level 3: Manual verification by STRhub (custom env or suggested code patch) */}
            <LevelAccordionItem
              level={1}
              id="verified-literal-run"
              title={t("verified.assisted.asIsAfterAssistedHeading")}
              scopeLabel={t("verified.levels.scope1")}
              statusLabel={describeStep1Outcome(report, t)}
              statusTone={passedRun ? "green" : "red"}
              open={openLevels[1]}
              onToggle={() => setOpenLevels((prev) => ({ ...prev, 1: !prev[1] }))}
            >
              <HeadedProvider>
                {(() => {
                  next();
                  return null;
                })()}
                <AsItIsOpening report={report}>{afterHeader}</AsItIsOpening>

                {!installBlocked && !afterHeader && !!report.install_detail?.diagnostics?.length && (
                  <BuildFailedCard report={report} buildLogHref={buildLogHref} />
                )}
                {!installBlocked && actionableIssues.length > 0 && (
                  <AutoDiagnostics
                    diagnostics={report.diagnostics}
                    hasStrhubFixture={data.hasStrhubFixture}
                    passedRun={passedRun}
                  />
                )}
                {!!report.author_known_issues?.length && (
                  <AuthorKnownIssues items={report.author_known_issues} />
                )}

                <GatesLadder
                  gates={report.gates}
                  extraRows={installBlocked ? undefined : extraGateRows}
                  blockedAt={blockedGate}
                  hideHowToRead
                />

                {hasRun1Annex && (
                  <p className="mt-2.5 text-sm text-muted-foreground">
                    <a
                      href="#verified-annex-run1"
                      onClick={openAnnex}
                      className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                    >
                      <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      <span>{t("verified.annex.jumpRun1")}</span>
                    </a>
                  </p>
                )}

                {!report.assisted_run?.attempted && hasOutputSection && (
                  <div id="verified-output-content" className="mt-6 scroll-mt-20">
                    <h3 className="mb-2 text-base font-semibold">
                      {t("verified.content.heading")}
                    </h3>
                    <OutputContent
                      stats={report.content_detail?.outputs?.[0]?.stats}
                      io={report.io_detail?.outputs?.[0]}
                      contentResolved={report.content_detail?.outputs?.[0]?.resolved}
                      panelLoci={data.provenance.length === 1 ? data.provenance[0].loci : undefined}
                      outputVerification={report.output_verification}
                      verdict={report.verdict}
                      gates={report.gates}
                      outputPreview={report.output_preview}
                      sliceScopeNote={report.slice_scope_note}
                    />
                  </div>
                )}

                {effectiveReadmeCheck && <ReadmeCheck check={effectiveReadmeCheck} />}

                {!report.assisted_run?.attempted && normalizedRecommendations.length > 0 && (
                  <div className="mt-5 rounded-lg border bg-muted/35 p-4 space-y-2">
                    <p className="text-sm font-semibold text-foreground">
                      {t("verified.recommendations.heading")}
                    </p>
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {normalizedRecommendations.map((rec, idx) => (
                        <li key={`${idx}-${rec.slice(0, 48)}`} className="flex gap-2 leading-relaxed">
                          <Diamond
                            className="mt-1.5 h-2.5 w-2.5 shrink-0 fill-current text-primary"
                            aria-hidden
                          />
                          <span><InlineCodeText text={rec} /></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </HeadedProvider>
            </LevelAccordionItem>

            <PlatformSelectorCard report={report} role={trialRole} />

            {(report.assisted_run?.attempted || report.assisted_run?.evaluated) && report.assisted_run && (
              <LevelAccordionItem
                level={2}
                id="verified-assisted-run"
                title={t("verified.assisted.heading")}
                scopeLabel={t("verified.levels.scope2")}
                statusLabel={
                  !report.assisted_run.attempted
                    ? t("verified.assisted.dualStep2NotExecutable")
                    : report.assisted_run.passed
                      ? t("verified.assisted.dualStep2Passed", {
                          count: String(report.assisted_run.adjustments?.length ?? 1),
                        })
                      : report.assisted_run.gates?.runs
                        ? t("verified.assisted.dualStep2StoppedOutput", {
                            count: String(report.assisted_run.adjustments?.length ?? 1),
                          })
                        : report.assisted_run.gates?.installs
                          ? t("verified.assisted.dualStep2StoppedRun", {
                              count: String(report.assisted_run.adjustments?.length ?? 1),
                            })
                          : t("verified.assisted.dualStep2StoppedInstall", {
                              count: String(report.assisted_run.adjustments?.length ?? 1),
                            })
                }
                statusTone={report.assisted_run.passed ? "amber" : "red"}
                open={openLevels[2]}
                onToggle={() => setOpenLevels((prev) => ({ ...prev, 2: !prev[2] }))}
              >
                {(() => {
                  next();
                  return null;
                })()}
                <AssistedVerificationSection
                  assisted={report.assisted_run}
                  repo={report.source.repo}
                  sha={report.source.ref_resolved ?? report.source.ref}
                  panelLoci={data.provenance.length === 1 ? data.provenance[0].loci : undefined}
                  sliceScopeNote={report.slice_scope_note}
                  recommendations={report.assisted_run.attempted ? normalizedRecommendations : undefined}
                  assistedLogs={assistedLogs}
                  hasManualVerification={Boolean(effectiveManualCompanion || existingManualSummary)}
                  manualReportHref={
                    effectiveManualCompanion
                      ? "#verified-manual-run"
                      : existingManualSummary?.href
                  }
                  strictInstallPassed={Boolean(report.gates?.installs)}
                  evidence={report.evidence}
                  undeterminedInputGap={hasUndeterminedInputGap(report)}
                />
              </LevelAccordionItem>
            )}

            {effectiveManualCompanion && (() => {
              const mSum = classifyManual({
                level: effectiveManualCompanion.report.level,
                verdict: effectiveManualCompanion.report.verdict?.code,
                instrument: "curated",
              });
              const mPassed = mSum?.kind === "pass" || mSum?.kind === "pass_errors";
              const mPatched = hasManualCodePatch(effectiveManualCompanion.report);
              return (
                <LevelAccordionItem
                  level={3}
                  id="verified-manual-run"
                  title={t("verified.levels.section3Title")}
                  scopeLabel={
                    mPatched
                      ? t("verified.levels.scope3Patch")
                      : t("verified.levels.scope3Env")
                  }
                  statusLabel={
                    mPassed
                      ? t("verified.levels.step3Passed")
                      : t("verified.levels.step3FailedPatch")
                  }
                  statusTone={mPassed ? "teal" : "red"}
                  open={openLevels[3]}
                  onToggle={() => setOpenLevels((prev) => ({ ...prev, 3: !prev[3] }))}
                >
                  {(() => {
                    next();
                    return null;
                  })()}
                  <ManualLevelBody
                    companion={effectiveManualCompanion}
                    panelLoci={data.provenance.length === 1 ? data.provenance[0].loci : undefined}
                  />
                </LevelAccordionItem>
              );
            })()}

            {/* Verification Data and Inputs Supplied Beyond the Repository */}
            {((!installBlocked ||
              Boolean(report.assisted_run?.gates?.installs) ||
              Boolean(report.assisted_run?.passed) ||
              Boolean(effectiveManualCompanion?.report.gates?.installs)) &&
              (data.provenance.length > 0 || data.hasStrhubFixture || !!localizedNeeded?.length)) && (
              <Section n={next()} title={t("verified.data.consolidatedHeading")}>
                {(data.provenance.length > 0 || data.hasStrhubFixture) && (
                  <VerificationData
                    provenance={data.provenance}
                    hasStrhubFixture={data.hasStrhubFixture}
                    installsPassed={Boolean(
                      report.gates?.installs ||
                        report.assisted_run?.gates?.installs ||
                        effectiveManualCompanion?.report.gates?.installs,
                    )}
                    runExecuted={
                      anyRunExecuted(report) || documentedRunExecuted(effectiveManualCompanion?.report)
                    }
                  />
                )}

                {report.datasets &&
                  report.datasets.length > 0 &&
                  report.datasets.some((leg) => leg.leg !== "external" && leg.available) && (
                  <div className="mt-5">
                    <h3 className="text-base font-semibold">{t("verified.matrix.heading")}</h3>
                    <VerificationMatrix
                      legs={report.datasets}
                      installsPassed={Boolean(
                        report.gates?.installs || report.assisted_run?.gates?.installs,
                      )}
                      verdictCode={report.assisted_run?.passed ? "runs" : report.verdict?.code}
                    />
                  </div>
                )}

                {(!installBlocked || Boolean(report.assisted_run?.passed)) && !!localizedNeeded?.length && (
                  <div className="mt-5">
                    <h3 className="text-base font-semibold">{t("verified.needed.heading")}</h3>
                    <BulletCard headingKey="verified.needed.heading" noteKey="verified.needed.note" items={localizedNeeded} />
                  </div>
                )}
              </Section>
            )}

            {/* Plain-language explanation of what the console / run result means */}
            <Section n={next()} title={t("verified.certificate.section.howToInterpret")}>
              <ResultInterpretationCard
                report={report}
                activeLogHref={activeInterpretationLogHref}
                manualReport={effectiveManualCompanion?.report}
              />
            </Section>

            {/* Evidence-based diagnosis and constructive repository suggestions */}
            <Section n={next()} title={t("verified.constructive.sectionTitle")}>
              <ConstructiveFeedbackCard
                report={report}
                buildLogHref={activeConstructiveBuildLogHref}
                runLogHref={activeConstructiveRunLogHref}
                recommendations={normalizedRecommendations}
              />
            </Section>

            {/* Clear titled Next Steps ("What can you do now?") BEFORE Conclusion */}
            {hasNextSteps && (
              <div id="verified-next-steps" className="scroll-mt-20">
                <Section n={next()} title={t("verified.trial.manualReview.nextStepsHeading")}>
                  {afterAssisted ??
                    (exactManualApproved && publishedManualHref ? (
                      <div className="rounded-lg border border-success/35 bg-success/5 p-4 text-sm dark:bg-success/10">
                        <p className="text-xs font-semibold uppercase tracking-wide text-success">
                          {t("verified.trial.existingManual.tag")}
                        </p>
                        <h3 className="mt-1.5 text-base font-semibold text-foreground">
                          {t("verified.trial.existingManual.passedTitle")}
                        </h3>
                        <p className="mt-1 leading-relaxed text-muted-foreground">
                          {t("verified.trial.existingManual.passedBody")}
                        </p>
                        <div className="mt-3">
                          <Link
                            href={publishedManualHref}
                            className="inline-flex items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-3 py-1.5 text-xs sm:text-sm font-semibold text-success transition-colors hover:bg-success/15 dark:bg-success/20 dark:hover:bg-success/30"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden />
                            <span>{t("verified.levels.openPublishedManual")}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <ManualOffer report={report} slug={slug} />
                    ))}
                </Section>
              </div>
            )}

            {history && (
              <Section n={next()} title={t("verified.history.heading")}>
                <VersionHistory
                  rows={history.rows}
                  current={{ slug: history.current.slug, sha: history.current.sha, instrument: history.current.instrument }}
                  repo={report.source.repo}
                />
              </Section>
            )}

            {/* Plain-Language Executive Conclusion */}
            <Section n={next()} title={t("verified.certificate.section.conclusion")}>
              <HumanConclusionCard
                report={report}
                manualReport={effectiveManualCompanion?.report}
                existingManual={existingManualSummary}
              />
            </Section>

            {/* Scope and Limitations (visible non-benchmarking and non-validation statement) */}
            <Section n={next()} title={t("verified.certificate.section.scope")}>
              <BoxedList
                lead={t("verified.certificate.text.scopeExec")}
                items={certificate.limitations}
                footer={certificate.scope.disclaimer}
              />
              <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                  <Link
                    href={GUIDE_URL}
                    className="font-medium text-primary hover:underline"
                  >
                    {t("verified.levels.requirementsLink")}
                  </Link>
                  <Link
                    href="/verified/how-to-read"
                    className="font-medium text-primary hover:underline"
                  >
                    {t("verified.gate.howToReadOpenFull")}
                  </Link>
                </div>
              </div>
            </Section>

            {!installBlocked && afterSource}

            {/* Collapsible Technical Annex (collapsed by default when Section 2 already shows the error terminal inline) */}
            <TechnicalAnnex
              report={report}
              strictLogs={strictLogs}
              assistedLogs={assistedLogs}
              preferredStrictLeg={preferredLog}
              installBlocked={installBlocked}
              strictOutputSummary={terminalOutput}
              assistedOutputSummary={assistedTerminalOutput}
              outputSectionHref={!report.assisted_run?.attempted ? outputSectionHref : undefined}
              strictDockerfile={strictDockerfile}
              repoDockerfile={repoDockerfile}
              localizedCaveats={localizedCaveats}
              conclusionItems={certificate.conclusion}
              defaultOpen={
                !passedRun &&
                !report.assisted_run?.passed &&
                !(report.assisted_run?.attempted && assistedLogs.length > 0)
              }
            />

            {permalink && staticPageUrl && <DisputeCard report={report} slug={slug} staticPageUrl={staticPageUrl} />}
          </>
        )}
      </div>
    </div>
  );
}
