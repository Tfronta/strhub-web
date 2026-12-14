"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Compass, Copy, Terminal } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type {
  VerifiedAssistedRun,
  VerifiedLevel,
  VerifiedOutputVerification,
  VerifiedReport,
} from "@/types/verified";
import { localizeAssistedAdjustment } from "@/lib/verified/localize-assisted";
import { buildReviewerDiagnostic } from "@/lib/verified/reviewer-diagnostic";
import { cn } from "@/lib/utils";
import { GatesLadder } from "./gates";
import { InlineCodeText } from "./inline-code";
import { OutputContent } from "./output";
import { RecordedTerminal, type ReportLog } from "./terminal";

function CopyBlock({
  label,
  code,
  hint,
}: {
  label: string;
  code: string;
  hint?: string;
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className="rounded-lg border bg-card p-4 shadow-2xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-success" aria-hidden />
          ) : (
            <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          )}
          <span>
            {copied
              ? t("verified.strhubDid.copiedCommand")
              : t("verified.strhubDid.copyCommand")}
          </span>
        </button>
      </div>
      <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 font-mono text-xs sm:text-sm leading-relaxed">
        <code>{code}</code>
      </pre>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

/**
 * Normalize container mount paths (`/data/in/input.bam`, `/data/ref/hg38.fa`, etc.)
 * and excess alignment spaces so a user can copy-paste into their own terminal.
 */
function toLocalUserCommand(rawCmd: string): string {
  return rawCmd
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\/data\/in\/input\.bam\b/g, "sample.bam")
    .replace(/\/data\/in\/input\.cram\b/g, "sample.cram")
    .replace(/\/data\/in\/input\.fastq\.gz\b/g, "sample.fastq.gz")
    .replace(/\/data\/in\/input\.fastq\b/g, "sample.fastq")
    .replace(/\/data\/ref\/hg38\.fa\b/g, "hg38.fa")
    .replace(/\/data\/in\/regions\.bed\b/g, "regions.bed")
    .replace(/\/data\/in\/regions\.json\b/g, "variant_catalog.json")
    .replace(/\/data\/in\/regions\.tsv\b/g, "regions.tsv")
    .replace(/\/data\/in\/([A-Za-z0-9._-]+)/g, "$1")
    .replace(/\/data\/ref\/([A-Za-z0-9._-]+)/g, "$1")
    .replace(/\/data\/out\/([A-Za-z0-9._/-]+)/g, "$1")
    .replace(/\/data\/out\b/g, "results");
}

function formatMaintainerReadmeSuggestion(assisted: VerifiedAssistedRun): string {
  const raw = assisted.readme_suggestion ?? "";
  if (!raw) return "";
  const verifiedRun = assisted.verified_commands?.run?.trim();
  const normalizedRun =
    verifiedRun && assisted.execution_basis !== "example"
      ? toLocalUserCommand(verifiedRun)
      : null;

  let inUsageFence = false;
  let seenUsageHeading = false;
  return raw
    .split("\n")
    .map((ln) => {
      if (/^##\s+Usage\b/i.test(ln.trim())) {
        seenUsageHeading = true;
        return ln;
      }
      if (seenUsageHeading && ln.trim().startsWith("```")) {
        inUsageFence = !inUsageFence;
        return ln;
      }
      if (
        ln.startsWith("#") ||
        ln.startsWith("```") ||
        ln.startsWith("sudo ") ||
        ln.startsWith("git ") ||
        ln.startsWith("cd ") ||
        ln.startsWith("mkdir ")
      ) {
        return ln;
      }
      if (inUsageFence && normalizedRun) {
        return normalizedRun;
      }
      return toLocalUserCommand(ln);
    })
    .join("\n");
}

function extractNamedPlaceholders(raw?: string | null): string {
  if (!raw) return "";
  const seen = new Set<string>();
  const out: string[] = [];
  const re = /`([^`]+)`/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const val = m[1].trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      out.push(`\`${val}\``);
    }
  }
  return out.slice(0, 4).join(", ");
}

function detectEvaluatedManifest(evidence?: VerifiedReport["evidence"]): string | null {
  if (!evidence?.length) return null;
  const manifestRe =
    /(?:^|\/)(install\.sh|environment\.ya?ml|env\.ya?ml|pyproject\.toml|setup\.py|Makefile|CMakeLists\.txt|Cargo\.toml)$/i;
  for (const ev of evidence) {
    const p = (ev.path ?? "").trim();
    if (p && manifestRe.test(p)) return p;
  }
  return null;
}

export function AssistedVerificationSection({
  assisted,
  repo,
  sha,
  panelLoci,
  sliceScopeNote,
  recommendations,
  assistedLogs,
  hasManualVerification = false,
  manualReportHref,
  strictInstallPassed = false,
  evidence,
  undeterminedInputGap = false,
}: {
  assisted: VerifiedAssistedRun;
  repo?: string;
  sha?: string;
  panelLoci?: string[];
  sliceScopeNote?: string | null;
  recommendations?: string[];
  assistedLogs?: ReportLog[];
  hasManualVerification?: boolean;
  manualReportHref?: string;
  strictInstallPassed?: boolean;
  evidence?: VerifiedReport["evidence"];
  undeterminedInputGap?: boolean;
}) {
  const { t, language } = useLanguage();
  const [showReadmeBlock, setShowReadmeBlock] = useState(false);
  const [buildLogText, setBuildLogText] = useState("");
  const [runLogText, setRunLogText] = useState("");

  const buildLogHref = assistedLogs?.find((l) => l.leg === "assisted-build")?.href;
  const runLogHref = assistedLogs?.find((l) => l.leg === "assisted-external")?.href;

  useEffect(() => {
    if (!assisted.attempted || assisted.passed) return;
    const ctrl = new AbortController();
    async function loadSnippet(href: string | undefined, setter: (v: string) => void) {
      if (!href) {
        setter("");
        return;
      }
      try {
        const res = await fetch(href, { signal: ctrl.signal });
        if (!res.ok) return;
        const txt = await res.text();
        if (!ctrl.signal.aborted) setter(txt.slice(-32_000));
      } catch {
        // ignore abort / offline
      }
    }
    void loadSnippet(buildLogHref, setBuildLogText);
    void loadSnippet(runLogHref, setRunLogText);
    return () => ctrl.abort();
  }, [assisted.attempted, assisted.passed, buildLogHref, runLogHref]);

  const vc = assisted.verified_commands;
  const installVerified = Boolean(assisted.passed || assisted.gates?.installs);

  // Build clean, numbered step-by-step boxes:
  // - When `assisted.passed`: full setup + run steps.
  // - When `installs` passed and `runs` stopped: validated setup steps only (so a reviewer doesn't start from scratch).
  const installOnlySteps: { key: string; label: string; code: string; hint?: string }[] = [];
  const localSteps: { key: string; label: string; code: string; hint?: string }[] = [];
  if (installVerified && vc) {
    const prereqLines: string[] = [];
    if (vc.extra_apt && vc.extra_apt.length > 0) {
      prereqLines.push(`sudo apt-get update && sudo apt-get install -y ${vc.extra_apt.join(" ")}`);
    }
    if (vc.git_https_rewrite) {
      prereqLines.push('git config --global url."https://github.com/".insteadOf "git@github.com:"');
    }
    if (prereqLines.length > 0) {
      installOnlySteps.push({
        key: "prereq",
        label: t("verified.assisted.stepPrereq", { n: String(installOnlySteps.length + 1) }),
        code: prereqLines.join("\n"),
      });
    }

    const repoClean = (repo || "https://github.com/owner/tool").replace(/\/+$/, "");
    const repoDir = repoClean.split("/").pop()?.replace(/\.git$/, "") || "tool";
    const cloneFlag = vc.init_submodules ? "--recursive " : "";
    const buildLines: string[] = [
      `git clone ${cloneFlag}${repoClean}`,
      `cd ${repoDir}`,
    ];
    if (sha) {
      buildLines.push(`git checkout ${sha}`);
    }
    if (vc.install && vc.install.length > 0) {
      buildLines.push(...vc.install);
    }
    installOnlySteps.push({
      key: "clone-build",
      label: t("verified.assisted.stepCloneBuild", { n: String(installOnlySteps.length + 1) }),
      code: buildLines.join("\n"),
    });

    if (assisted.passed) {
      localSteps.push(...installOnlySteps);
      if (vc.run) {
        const runLines: string[] = [];
        if (vc.mkdir_dirs && vc.mkdir_dirs.length > 0) {
          for (const d of vc.mkdir_dirs) runLines.push(`mkdir -p ${d}`);
        }
        runLines.push(toLocalUserCommand(vc.run));
        localSteps.push({
          key: "run",
          label: t("verified.assisted.stepRunLocal", { n: String(localSteps.length + 1) }),
          code: runLines.join("\n"),
          hint: t("verified.assisted.stepRunHint"),
        });
      }
    }
  }

  const reviewerDiag =
    assisted.attempted && !assisted.passed
      ? buildReviewerDiagnostic(assisted, buildLogText, runLogText, language)
      : null;

  const assistedStats = assisted.content_detail?.outputs?.[0]?.stats;
  const assistedIo = assisted.io_detail?.outputs?.[0];
  // Never display partial/internal log files (such as bpipe's commandlog.txt) as
  // "Generated and verified output" when Run 2 failed before passing `runs + io`.
  const hasAssistedOutput = Boolean(
    assisted.passed && (assistedStats || assistedIo || assisted.output_preview),
  );
  const outputVerif: VerifiedOutputVerification | undefined = assisted.passed
    ? {
        io_passed: Boolean(assisted.gates?.io),
        content_verified: Boolean(assisted.content_verified),
        status: assisted.content_verified
          ? "content_verified"
          : "output_only_content_unverified",
      }
    : undefined;

  function openAnnex() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("strhub:open-annex"));
    }
  }

  const effectiveSkipCode =
    undeterminedInputGap && assisted.skip_reason_code === "unsupported_input_type"
      ? "input_undetermined"
      : assisted.skip_reason_code;
  const skipKey = effectiveSkipCode
    ? `verified.assisted.skip_${effectiveSkipCode}`
    : "";
  const namedPlaceholders =
    effectiveSkipCode === "unresolved_placeholders"
      ? extractNamedPlaceholders(assisted.skip_reason)
      : "";
  const specificFormatMatch =
    effectiveSkipCode === "unsupported_input_type"
      ? assisted.skip_reason?.match(/\((FAST5\/POD5|MAF|VCF)\)/i)
      : null;
  const localizedSkipReason = namedPlaceholders
    ? t("verified.assisted.skip_unresolved_placeholders_named", {
        list: namedPlaceholders,
      })
    : specificFormatMatch?.[1]
      ? t("verified.assisted.skip_unsupported_input_type_named", {
          fmt: specificFormatMatch[1].toUpperCase(),
        })
      : skipKey && t(skipKey) !== skipKey
        ? t(skipKey)
        : assisted.skip_reason || t("verified.assisted.skip_default");

  const detectedManifest = detectEvaluatedManifest(evidence);
  const localizedAdjustments = (assisted.adjustments ?? []).map((rawAdj) => {
    const loc = localizeAssistedAdjustment(rawAdj, language);
    if (
      reviewerDiag?.primaryBinaryMissing &&
      rawAdj.rule_id === "standard_manifest_in_root" &&
      /conda env create/i.test(rawAdj.author_fix ?? "") &&
      !/exit 127|compilation step/i.test(rawAdj.author_fix ?? "")
    ) {
      const mEf = (rawAdj.adjustment_applied ?? "").match(/`([^`]+\.ya?ml)`/i);
      const ef = mEf?.[1] ?? "environment.yml";
      return {
        ...loc,
        author_fix:
          language === "es"
            ? `Incluí el ejecutable principal o su herramienta de compilación en \`${ef}\`, o documentá el paso de compilación luego de \`conda activate\` en \`README.md\`.`
            : language === "pt"
              ? `Inclua o executável principal ou sua ferramenta de compilação em \`${ef}\`, ou documente a etapa de compilação após \`conda activate\` no \`README.md\`.`
              : `Include the primary executable or build toolchain in \`${ef}\`, or document the compilation step after \`conda activate\` in \`README.md\`.`,
      };
    }
    return loc;
  });

  const envCheckSummary = strictInstallPassed
    ? t("verified.assisted.thisRunEnvPassedStage1")
    : detectedManifest
      ? t("verified.assisted.thisRunEnvFoundManifest", {
          file: `\`${detectedManifest}\``,
        })
      : assisted.skip_reason_code === "no_standard_installer"
        ? t("verified.assisted.thisRunEnvNoManifest")
        : t("verified.assisted.thisRunEnvCheckedTree");

  return (
    <div className="space-y-5">
      <div
        className={cn(
          "rounded-xl border p-4 sm:p-5",
          assisted.passed
            ? "border-warning/35 bg-warning/5 dark:bg-warning/10"
            : "border-border bg-muted/35",
        )}
      >
        <div className="flex items-start gap-3">
          {assisted.passed ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-base sm:text-lg font-semibold text-foreground">
              {!assisted.attempted
                ? t("verified.assisted.notExecutableTitle")
                : assisted.passed
                  ? t("verified.assisted.passedTitle")
                  : assisted.exploration_retained_stage1
                    ? t("verified.levels.notNeededPassed1")
                    : assisted.gates?.runs
                    ? t("verified.assisted.stoppedOutputTitle")
                    : assisted.gates?.installs
                      ? t("verified.assisted.stoppedRunTitle")
                      : t("verified.assisted.stoppedInstallTitle")}
            </p>
            {!assisted.attempted ? (
              <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4 space-y-2.5 text-sm sm:text-base leading-relaxed">
                <p className="text-sm font-semibold text-foreground">
                  {t("verified.assisted.thisRunEvaluatedHeading")}
                </p>
                <ul className="space-y-2 text-sm sm:text-base text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="font-semibold text-foreground">1.</span>
                    <span>
                      <strong className="font-semibold text-foreground">
                        {t("verified.assisted.thisRunEnvLabel")}
                      </strong>{" "}
                      <InlineCodeText text={envCheckSummary} />
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-foreground">2.</span>
                    <span>
                      <strong className="font-semibold text-foreground">
                        {t("verified.assisted.thisRunCmdLabel")}
                      </strong>{" "}
                      <span className="text-foreground/95">
                        <InlineCodeText text={localizedSkipReason} />
                      </span>
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-foreground">3.</span>
                    <span>
                      <strong className="font-semibold text-foreground">
                        {t("verified.assisted.thisRunActionLabel")}
                      </strong>{" "}
                      {t("verified.assisted.thisRunNoContainerAction")}
                    </span>
                  </li>
                </ul>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
                  {assisted.passed
                    ? t("verified.assisted.passedBody")
                    : hasManualVerification
                      ? t("verified.assisted.stoppedBodyWithManual")
                      : t("verified.assisted.stoppedBody")}
                </p>
                {localizedAdjustments.length > 0 && (
                  <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4 space-y-2">
                    <p className="text-sm font-semibold text-foreground">
                      {t("verified.assisted.thisRunAppliedHeading", {
                        count: String(localizedAdjustments.length),
                      })}
                    </p>
                    <ul className="space-y-1.5 text-sm sm:text-base text-foreground/90">
                      {localizedAdjustments.map((adj, idx) => (
                        <li key={`sum-${adj.rule_id}-${idx}`} className="flex gap-2 leading-relaxed">
                          <span className="font-semibold text-primary">{idx + 1}.</span>
                          <span>
                            <InlineCodeText text={adj.adjustment_applied} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {assisted.attempted && (
              <p className="text-sm font-medium text-muted-foreground pt-0.5">
                {t("verified.assisted.readOnlyGuarantee")}
              </p>
            )}
          </div>
        </div>
      </div>

      {localizedAdjustments.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-base font-semibold">
            {t(
              assisted.passed
                ? "verified.assisted.adjustmentsHeading"
                : "verified.assisted.adjustmentsAttemptedHeading",
            )}
          </h3>
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-sm font-semibold text-muted-foreground">
                <tr>
                  <th className="px-3.5 py-2.5">{t("verified.assisted.colWhatFailed")}</th>
                  <th className="px-3.5 py-2.5">{t("verified.assisted.colAdjustment")}</th>
                  <th className="px-3.5 py-2.5">{t("verified.assisted.colAuthorFix")}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {localizedAdjustments.map((adj, idx) => (
                  <tr key={`${adj.rule_id}-${idx}`} className="align-top">
                    <td className="px-3.5 py-3 leading-relaxed text-muted-foreground">
                      <InlineCodeText text={adj.what_failed_strict} />
                    </td>
                    <td className="px-3.5 py-3 leading-relaxed font-medium text-foreground">
                      <InlineCodeText text={adj.adjustment_applied} />
                    </td>
                    <td className="px-3.5 py-3 leading-relaxed text-foreground/90">
                      <InlineCodeText text={adj.author_fix} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {recommendations && recommendations.length > 0 && (
        <div className="rounded-lg border bg-muted/35 p-4 space-y-2">
          <p className="text-sm font-semibold text-foreground">
            {t("verified.recommendations.heading")}
          </p>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            {recommendations.map((rec, idx) => (
              <li key={`${idx}-${rec.slice(0, 40)}`} className="flex gap-2 leading-relaxed">
                <span aria-hidden="true">&bull;</span>
                <span><InlineCodeText text={rec} /></span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {assisted.passed && localSteps.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold">
            {t("verified.assisted.stepsHeading")}
          </h3>
          <div className="space-y-3">
            {localSteps.map((step) => (
              <CopyBlock
                key={step.key}
                label={step.label}
                code={step.code}
                hint={step.hint}
              />
            ))}
          </div>
        </div>
      )}

      {assisted.passed && Boolean(assisted.readme_suggestion) && (
        <div className="space-y-3 rounded-lg border bg-muted/25 p-3.5 sm:p-4">
          <button
            type="button"
            onClick={() => setShowReadmeBlock((v) => !v)}
            className="text-sm font-medium text-primary underline underline-offset-2"
          >
            {showReadmeBlock
              ? t("verified.assisted.hideReadmeBlock")
              : t("verified.assisted.showReadmeBlock")}
          </button>

          {showReadmeBlock && assisted.readme_suggestion && (
            <CopyBlock
              label={t("verified.assisted.readmeSuggestionLabel")}
              code={formatMaintainerReadmeSuggestion(assisted)}
              hint={t("verified.assisted.readmeSuggestionHint")}
            />
          )}
        </div>
      )}

      {assisted.attempted && !assisted.passed && reviewerDiag && (
        <div className="rounded-xl border border-border bg-muted/30 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 shrink-0 text-info" aria-hidden />
              <h3 className="text-base font-semibold text-foreground">
                {t("verified.assisted.reviewerGuideHeading")}
              </h3>
            </div>
            <span className="inline-flex items-center rounded-full border border-info/30 bg-info/10 px-2.5 py-0.5 text-xs font-semibold text-info dark:bg-info/20">
              {hasManualVerification
                ? t("verified.assisted.reviewerGuideBadgeWithManual")
                : t("verified.assisted.reviewerGuideBadge")}
            </span>
          </div>

          {reviewerDiag.installPassed && !reviewerDiag.primaryBinaryMissing && installOnlySteps.length > 0 && (
            <div className="space-y-2.5">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t("verified.assisted.reviewerInstallReadyTitle")}
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t("verified.assisted.reviewerInstallReadyBody")}
                </p>
              </div>
              <div className="space-y-2.5">
                {installOnlySteps.map((step) => (
                  <CopyBlock
                    key={`rev-${step.key}`}
                    label={step.label}
                    code={step.code}
                    hint={step.hint}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              {t("verified.assisted.reviewerDiagnosisTitle")}
            </p>
            {reviewerDiag.findings.length > 0 ? (
              <ul className="space-y-2.5">
                {reviewerDiag.findings.map((f) => (
                  <li
                    key={f.id}
                    className="rounded-md border bg-card/85 p-3 text-sm leading-relaxed space-y-1"
                  >
                    <p className="font-medium text-foreground">
                      <InlineCodeText text={f.where} />
                    </p>
                    <p className="text-muted-foreground">
                      <InlineCodeText text={f.tryNext} />
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("verified.assisted.reviewerNoSignalBody")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 text-sm">
            <p className="text-muted-foreground">
              {hasManualVerification
                ? t("verified.assisted.reviewerClosingWithManual")
                : t("verified.assisted.reviewerClosingNoManual")}
            </p>
            {hasManualVerification && manualReportHref && !manualReportHref.startsWith("#") ? (
              <Link
                href={manualReportHref}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
              >
                <span>{t("verified.levels.openPublishedManual")}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            ) : (
              <a
                href={hasManualVerification ? manualReportHref || "#verified-manual-run" : "#verified-next-steps"}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
              >
                <span>
                  {hasManualVerification
                    ? t("verified.assisted.reviewerOpenManualCta")
                    : t("verified.assisted.reviewerRequestManualCta")}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>
      )}

      {assisted.attempted && !assisted.passed && assistedLogs && assistedLogs.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-base font-semibold text-foreground">
            {t("verified.assisted.errorTerminalHeading")}
          </h3>
          <p className="text-sm text-muted-foreground">
            {t("verified.assisted.errorTerminalHint")}
          </p>
          <RecordedTerminal
            logs={assistedLogs}
            preferredLeg={assisted.gates?.installs === false ? "assisted-build" : "assisted-external"}
            preflight={false}
            scrollToEnd
          />
        </div>
      )}

      {assisted.attempted && (
        <div className="space-y-2">
          <GatesLadder gates={assisted.gates as Record<VerifiedLevel, boolean>} hideHowToRead />
          <p className="text-sm text-muted-foreground">
            <a
              href="#verified-annex-run2"
              onClick={openAnnex}
              className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
            >
              <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{t("verified.annex.jumpRun2")}</span>
            </a>
          </p>
        </div>
      )}

      {hasAssistedOutput && (
        <div className="pt-1">
          <h3 className="mb-2 text-base font-semibold">
            {t("verified.assisted.outputHeading")}
          </h3>
          <OutputContent
            stats={assistedStats}
            io={assistedIo}
            contentResolved={assisted.content_detail?.outputs?.[0]?.resolved}
            panelLoci={panelLoci}
            outputVerification={outputVerif}
            gates={assisted.gates as Record<VerifiedLevel, boolean>}
            outputPreview={assisted.output_preview}
            sliceScopeNote={sliceScopeNote}
          />
        </div>
      )}
    </div>
  );
}
