"use client";

import Link from "next/link";
import { ArrowRight, Diamond } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { hasUndeterminedInputGap, isStrictRuns } from "@/lib/verified/badge";
import { hasReportedErrors } from "@/lib/verified/diagnostics";
import { shortSha } from "@/lib/verified/history";
import { classifyManual } from "@/lib/verified/status-summary";
import { blockedBeforeInstall, blockedGateOf, documentedRunExecuted } from "@/lib/verified/gate-state";
import { DATASET_PROVENANCE } from "@/lib/verified/dataset-provenance";
import type { VerifiedReport } from "@/types/verified";
import { isCliMappingBoundary } from "./result-interpretation";

function resolveDatasetDescription(
  report: VerifiedReport | null | undefined,
  t: (key: string, vars?: Record<string, string>) => string,
): string {
  if (!report) return "";
  const types: string[] = [];
  for (const leg of report.datasets ?? []) {
    if (leg.type && !types.includes(leg.type)) types.push(leg.type);
  }
  if (types.length === 0 && report.input_contract?.type) {
    types.push(report.input_contract.type);
  }
  const labels = types
    .map((type) => {
      const k = `verified.data.provenance.${type}.name`;
      const localized = t(k);
      if (localized && localized !== k) return localized;
      return DATASET_PROVENANCE[type]?.name ?? "";
    })
    .filter(Boolean);
  if (labels.length > 0) return labels.join("; ");
  return report.datasets?.find((d) => d.leg === "external" && d.dataset)?.dataset ?? "";
}

export interface ExistingManualSummary {
  passed: boolean;
  sha: string;
  generated?: string | null;
  href: string;
}

export interface HumanConclusionItem {
  title: string;
  body: string;
  linkHref?: string;
  linkLabel?: string;
}

export function buildHumanConclusion(
  report: VerifiedReport,
  isManualRun: boolean,
  t: (key: string, vars?: Record<string, string>) => string,
  manualReport?: VerifiedReport | null,
  existingManual?: ExistingManualSummary | null,
): { items: HumanConclusionItem[] } {
  const gates = report.gates ?? {};
  const v = report.verdict;
  const code = v?.code;
  const strictRuns = isStrictRuns(report);
  const assistedPassed = Boolean(report.assisted_run?.passed);
  const assistedAttempted = Boolean(report.assisted_run?.attempted);
  const assistedInstalls = Boolean(report.assisted_run?.gates?.installs);
  const hasErrors = hasReportedErrors(report.diagnostics);
  const installBlocked = blockedBeforeInstall(report);
  const procUnestablished = blockedGateOf(report) !== null;

  const isOurs =
    !hasUndeterminedInputGap(report) &&
    (report.step1?.code === "ours" ||
      code === "out_of_scope" ||
      v?.basis === "strhub_infra" ||
      v?.basis === "scope" ||
      v?.basis === "strhub" ||
      (!isManualRun &&
        !strictRuns &&
        !assistedPassed &&
        code !== "fails" &&
        (installBlocked || procUnestablished) &&
        report.step1?.code !== "cannot_tell"));

  const manualSum = manualReport
    ? classifyManual({
        level: manualReport.level,
        verdict: manualReport.verdict?.code,
        instrument: "curated",
      })
    : null;
  const manualCompanionPassed =
    !isManualRun &&
    (manualSum?.kind === "pass" || manualSum?.kind === "pass_errors");

  let workBody: string;
  let docsBody: string;

  if (isManualRun) {
    if (strictRuns) {
      workBody = t("verified.humanConclusion.workManualPass");
      docsBody = t("verified.humanConclusion.docsManualPass");
    } else {
      workBody = t("verified.humanConclusion.workManualFail");
      docsBody = t("verified.humanConclusion.docsManualFail");
    }
  } else if (strictRuns) {
    workBody = hasErrors
      ? t("verified.humanConclusion.workRunsWarnings")
      : t("verified.humanConclusion.workRuns");
    docsBody = t("verified.humanConclusion.docsRuns");
  } else if (assistedPassed) {
    workBody = t("verified.humanConclusion.workAdjusted");
    docsBody = t("verified.humanConclusion.docsAdjusted");
  } else if (manualCompanionPassed) {
    workBody = t("verified.humanConclusion.workManualCompanionPass");
    docsBody = t("verified.humanConclusion.docsManualCompanionPass");
  } else if (!isManualRun && manualSum?.kind === "fail") {
    workBody = t("verified.humanConclusion.workManualFail");
    docsBody = t("verified.humanConclusion.docsManualFail");
  } else if (assistedAttempted && assistedInstalls) {
    workBody = t("verified.humanConclusion.workAssistedStoppedRun");
    docsBody = t("verified.humanConclusion.docsAssistedStoppedRun");
  } else if (assistedAttempted) {
    workBody = t("verified.humanConclusion.workAssistedStoppedInstall");
    docsBody = t("verified.humanConclusion.docsAssistedStoppedInstall");
  } else if (isOurs) {
    if (isCliMappingBoundary(report)) {
      workBody =
        gates.installs &&
        t("verified.humanConclusion.workInstalledCliBoundary") !==
          "verified.humanConclusion.workInstalledCliBoundary"
          ? t("verified.humanConclusion.workInstalledCliBoundary")
          : t("verified.humanConclusion.workCliBoundary") !==
              "verified.humanConclusion.workCliBoundary"
            ? t("verified.humanConclusion.workCliBoundary")
            : t("verified.humanConclusion.workOurs");
      docsBody =
        t("verified.humanConclusion.docsCliBoundary") !==
        "verified.humanConclusion.docsCliBoundary"
          ? t("verified.humanConclusion.docsCliBoundary")
          : t("verified.humanConclusion.docsOurs");
    } else {
      workBody = t("verified.humanConclusion.workOurs");
      docsBody = t("verified.humanConclusion.docsOurs");
    }
  } else if (code === "undetermined" && gates.installs && !documentedRunExecuted(report)) {
    // Installed, then stopped before the documented command ran: neither a
    // failed run nor missing setup steps.
    workBody = t("verified.humanConclusion.workInstalledNotRun");
    docsBody = t("verified.humanConclusion.docsInstalledNotRun");
  } else if (code === "undetermined") {
    workBody = t("verified.humanConclusion.workCannotTell");
    docsBody = t("verified.humanConclusion.docsCannotTell");
  } else if (gates.installs) {
    workBody = t("verified.humanConclusion.workStoppedRun");
    docsBody = t("verified.humanConclusion.docsStoppedRun");
  } else {
    workBody = t("verified.humanConclusion.workStoppedInstall");
    docsBody = t("verified.humanConclusion.docsStoppedInstall");
  }

  const datasetDesc = resolveDatasetDescription(report, t);
  const manualDatasetDesc = resolveDatasetDescription(manualReport, t) || datasetDesc;

  let dataBody: string;
  if (v?.basis === "example" && gates.installs) {
    dataBody = t("verified.humanConclusion.dataExample");
  } else if (strictRuns || assistedPassed || (isManualRun && gates.installs)) {
    dataBody = datasetDesc
      ? t("verified.humanConclusion.dataPublicNamed", { dataset: datasetDesc })
      : t("verified.humanConclusion.dataPublic");
  } else if (manualCompanionPassed) {
    dataBody = manualDatasetDesc
      ? t("verified.humanConclusion.dataManualCompanionNamed", { dataset: manualDatasetDesc })
      : t("verified.humanConclusion.dataManualCompanionPublic");
  } else if (
    (gates.installs && code === "fails") ||
    (assistedAttempted && assistedInstalls) ||
    (!isManualRun && manualSum?.kind === "fail" && Boolean(manualReport?.gates?.installs))
  ) {
    dataBody = datasetDesc
      ? t("verified.humanConclusion.dataAttemptedNamed", { dataset: datasetDesc })
      : t("verified.humanConclusion.dataAttempted");
  } else {
    dataBody = t("verified.humanConclusion.dataNone");
  }

  const items: HumanConclusionItem[] = [
    { title: t("verified.humanConclusion.qWork"), body: workBody },
  ];

  if (!isManualRun && !manualReport && existingManual) {
    const verLabel = shortSha(existingManual.sha || report.source?.ref_resolved || report.source?.ref);
    items.push({
      title: t("verified.humanConclusion.qExistingManual", { ver: verLabel }),
      body: existingManual.passed
        ? t("verified.humanConclusion.existingManualPassBody", { ver: verLabel })
        : t("verified.humanConclusion.existingManualFailBody", { ver: verLabel }),
      linkHref: existingManual.href,
      linkLabel: t("verified.humanConclusion.existingManualLink"),
    });
  }

  items.push(
    { title: t("verified.humanConclusion.qDocs"), body: docsBody },
    { title: t("verified.humanConclusion.qData"), body: dataBody },
    {
      title: t("verified.humanConclusion.qScope"),
      body: t("verified.humanConclusion.scopeBody"),
    },
  );

  return { items };
}

export function HumanConclusionCard({
  report,
  isManualRun = false,
  manualReport,
  existingManual,
}: {
  report: VerifiedReport;
  isManualRun?: boolean;
  manualReport?: VerifiedReport | null;
  existingManual?: ExistingManualSummary | null;
}) {
  const { t } = useLanguage();
  const { items } = buildHumanConclusion(
    report,
    isManualRun,
    t,
    manualReport,
    existingManual,
  );

  return (
    <div className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-5 text-base leading-relaxed dark:border-border dark:bg-card">
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.title} className="flex items-start gap-2.5">
            <Diamond
              className="mt-1.5 h-3 w-3 shrink-0 fill-current text-primary"
              aria-hidden
            />
            <p className="leading-relaxed">
              <strong className="font-semibold text-foreground">{item.title}</strong>{" "}
              <span className="text-foreground/90">{item.body}</span>
              {item.linkHref && item.linkLabel && (
                <>
                  {" "}
                  <Link
                    href={item.linkHref}
                    className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-2 hover:opacity-85"
                  >
                    <span>{item.linkLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
