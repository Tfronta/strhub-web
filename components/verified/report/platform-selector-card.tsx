"use client";

import { useState } from "react";
import { ArrowRight, Dna, Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type { VerifiedReport } from "@/types/verified";
import type { PlatformOverride, TrialRole } from "@/lib/verified/trial";
import { isStrictRuns } from "@/lib/verified/badge";
import { repoSlugOf } from "@/lib/verified/repo-url";
import { isNonShellCommandSnippet } from "@/lib/verified/step1";

function isNonShellLibraryReport(report: VerifiedReport): boolean {
  if (report.assisted_run?.skip_reason_code === "no_run_command") return true;
  const skipReason = report.assisted_run?.skip_reason ?? "";
  const verdictReason = report.verdict?.reason ?? "";
  if (
    /interactive library function call|non-shell API/i.test(skipReason) ||
    /interactive library function call|non-shell API/i.test(verdictReason)
  ) {
    return true;
  }
  const cmdEv = report.evidence?.find((e) => e.claim === "run_command");
  const rawCmd = (cmdEv?.text || report.run?.cmd || "").trim();
  if (rawCmd && isNonShellCommandSnippet(rawCmd)) return true;
  return false;
}

/**
 * Pure check: true when Level 1 stopped because the documented command takes
 * BAM or FASTQ input without declaring a sequencing platform, and Level 2 has
 * not yet run with an explicit platform override.
 */
export function needsPlatformSelection(report: VerifiedReport): boolean {
  const passed1 = isStrictRuns(report);
  if (passed1 || report.assisted_run?.passed) return false;
  if (report.assisted_run?.platform_override) return false;
  if (isNonShellLibraryReport(report)) return false;
  if (
    report.instrument === "curated" ||
    report.environment?.source === "prepared" ||
    Boolean(report.preparation)
  ) {
    return false;
  }
  if (report.assisted_run?.skip_reason_code === "platform_undeclared") {
    return true;
  }
  if (report.procedure_review?.blocker === "input_platform_unproven") {
    return true;
  }
  const reason = report.verdict?.reason ?? "";
  if (
    reason.includes("Sequencing platform is undeclared") ||
    reason.includes("Counting platform mentions does not establish")
  ) {
    return true;
  }
  return false;
}

export function PlatformSelectorCard({
  report,
  role,
}: {
  report: VerifiedReport;
  role?: TrialRole;
}) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<PlatformOverride | null>(null);
  const [error, setError] = useState<string | null>(null);

  const repo = report.source?.repo?.trim() ?? "";
  const sha = (report.source?.ref_resolved ?? report.source?.ref ?? "").trim();

  if (!needsPlatformSelection(report) || !repoSlugOf(repo)) {
    return null;
  }

  const shortSha = sha ? sha.slice(0, 7) : "HEAD";

  async function runWithPlatform(choice: PlatformOverride) {
    if (selected) return;
    setError(null);
    setSelected(choice);
    try {
      const res = await fetch("/api/verify/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repo,
          ...(sha ? { ref: sha } : {}),
          ...(role ? { role } : {}),
          platformOverride: choice,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || typeof data.url !== "string") {
        const code = typeof data.error === "string" ? data.error : "";
        const errKey = code ? `verified.start.error.${code}` : "";
        const localized = errKey ? t(errKey) : "";
        setError(
          localized && localized !== errKey
            ? localized
            : t("verified.platformSelector.errorGeneric"),
        );
        setSelected(null);
        return;
      }
      if (typeof window !== "undefined") {
        window.location.assign(data.url);
      }
    } catch {
      setError(t("verified.platformSelector.errorGeneric"));
      setSelected(null);
    }
  }

  return (
    <section
      aria-labelledby="platform-selector-heading"
      className="my-5 rounded-lg border border-info/35 bg-info/5 p-4 sm:p-5 dark:bg-info/10"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-info/30 bg-info/10 px-2.5 py-0.5 text-xs font-semibold text-info dark:bg-info/20">
          <Dna className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {t("verified.platformSelector.badge")}
        </span>
      </div>
      <h3
        id="platform-selector-heading"
        className="mt-2.5 text-base sm:text-lg font-semibold text-foreground"
      >
        {t("verified.platformSelector.title")}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        {t("verified.platformSelector.body", { sha: shortSha })}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={selected !== null}
          onClick={() => runWithPlatform("short_reads")}
          className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3 text-left transition-colors hover:border-info/50 hover:bg-info/5 disabled:cursor-not-allowed disabled:opacity-65 dark:hover:bg-info/15"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {selected === "short_reads"
                ? t("verified.platformSelector.starting")
                : t("verified.platformSelector.shortReadsLabel")}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("verified.platformSelector.shortReadsSub")}
            </p>
          </div>
          {selected === "short_reads" ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-info" aria-hidden />
          ) : (
            <ArrowRight className="h-4 w-4 shrink-0 text-info transition-transform group-hover:translate-x-0.5" aria-hidden />
          )}
        </button>

        <button
          type="button"
          disabled={selected !== null}
          onClick={() => runWithPlatform("long_reads")}
          className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3 text-left transition-colors hover:border-info/50 hover:bg-info/5 disabled:cursor-not-allowed disabled:opacity-65 dark:hover:bg-info/15"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {selected === "long_reads"
                ? t("verified.platformSelector.starting")
                : t("verified.platformSelector.longReadsLabel")}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("verified.platformSelector.longReadsSub")}
            </p>
          </div>
          {selected === "long_reads" ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-info" aria-hidden />
          ) : (
            <ArrowRight className="h-4 w-4 shrink-0 text-info transition-transform group-hover:translate-x-0.5" aria-hidden />
          )}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs sm:text-sm text-destructive dark:bg-destructive/20"
        >
          {error}
        </p>
      )}
    </section>
  );
}
