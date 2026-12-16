/**
 * Step 1, the documented run, in the reader's language.
 *
 * The engine decides which of the four things happened and writes it into the
 * report (harness/certificate_text.py::step1_says); this only says it in es,
 * en or pt. The wording is fixed in the engine's docs/PLAN-Paso-1.md, and two
 * rules survive translation:
 *
 *   - no sentence says the tool does not work, because no run established
 *     that. `does_not_run` says a third party following the README did not
 *     reach the end, and invites a fix;
 *   - `ours` is a limitation of STRhub's reference data or of its own reader.
 *     It is never rendered as the tool failing, and it asks nothing of the
 *     author's README.
 *
 * A report written before the engine carried `step1` returns null, and the
 * page shows the verdict alone rather than inventing a sentence for it.
 */
import type { VerifiedReport, VerifiedStep1, VerifiedStep1Block } from "@/types/verified";

export type Step1Tone = "green" | "red" | "grey";

export interface Step1Display {
  code: VerifiedStep1["code"];
  headline: string;
  body: string;
  /** The guide's blocks, named in the reader's language. Empty unless the gap is the commit's. */
  missing: string[];
  missingTitle: string;
  guideHref: string;
  guideLabel: string;
  tone: Step1Tone;
}

const TONE: Record<VerifiedStep1["code"], Step1Tone> = {
  runs: "green",
  does_not_run: "red",
  cannot_tell: "grey",
  ours: "grey",
  none: "grey",
};

/** The native requirements guide rendered inside STRhub (PT/ES/EN). */
export const GUIDE_URL = "/verified/requirements";

type Translate = (key: string, params?: Record<string, string>) => string;

export function step1For(
  step1: VerifiedStep1 | null | undefined,
  t: Translate,
  options?: { installPassed?: boolean },
): Step1Display | null {
  if (!step1?.code || step1.code === "none") return null;
  const blocks: VerifiedStep1Block[] = step1.missing ?? [];
  const useInstalledVariant = step1.code === "cannot_tell" && options?.installPassed === true;
  const installedHeadlineKey = "verified.trial.step1.headline.installed_cannot_run";
  const installedBodyKey = "verified.trial.step1.body.installed_cannot_run";
  const headline =
    useInstalledVariant && t(installedHeadlineKey) !== installedHeadlineKey
      ? t(installedHeadlineKey)
      : t(`verified.trial.step1.headline.${step1.code}`);
  const body =
    useInstalledVariant && t(installedBodyKey) !== installedBodyKey
      ? t(installedBodyKey)
      : t(`verified.trial.step1.body.${step1.code}`);
  return {
    code: step1.code,
    headline,
    body,
    missing: blocks.map((b) => t(`verified.trial.step1.blocks.${b}`)),
    missingTitle: t("verified.trial.step1.missingTitle"),
    guideHref: GUIDE_URL,
    guideLabel: t("verified.trial.step1.guideLink"),
    tone: TONE[step1.code],
  };
}

/**
 * True when an extracted invocation line is an interactive library expression
 * (such as an R assignment `res <- fn(` or an unclosed function call from `.Rmd`)
 * rather than a runnable shell CLI command.
 */
export function isNonShellCommandSnippet(cmd: string): boolean {
  const trimmed = cmd.trim();
  if (!trimmed) return false;
  if (/\s<-\s/.test(trimmed)) return true;
  if (/^[A-Za-z_.][A-Za-z0-9_.$]*\s+=\s+[A-Za-z_.][A-Za-z0-9_.:]*\s*\(/.test(trimmed)) {
    return true;
  }
  if (
    /^[A-Za-z_.][A-Za-z0-9_.]*\s*\(/.test(trimmed) &&
    !/^(?:Rscript|R|python3?|perl|bash|sh)\b/.test(trimmed)
  ) {
    return true;
  }
  return /^[A-Za-z][\w.]*\s*(?:(?:<-|=)\s*[A-Za-z][\w.]*\s*)?\([^)]*$/.test(trimmed);
}

/**
 * Build a ready-to-paste Markdown snippet containing the 4 blocks from
 * docs/GUIA-PASO-1.md (Install, Quick run command, Input, Output).
 * Pre-fills any block already detected in `report.evidence` and marks
 * missing blocks with explicit placeholders so the maintainer can fill them.
 */
export function buildReadmeTemplate(
  report: Pick<VerifiedReport, "tool" | "step1" | "verdict" | "evidence" | "io_detail" | "run">
): string {
  const toolName = report.tool?.name || "mytool";
  const bin = toolName.toLowerCase().replace(/[^a-z0-9_-]/g, "") || "mytool";
  const gapItems = new Set((report.verdict?.readme_gaps ?? []).map((g) => g.item));
  const missing = new Set([
    ...(report.step1?.missing ?? []),
    ...(gapItems.has("install") ? (["install"] as const) : []),
    ...(gapItems.has("command") ? (["command"] as const) : []),
    ...(gapItems.has("input") ? (["input"] as const) : []),
    ...(gapItems.has("output") ? (["output"] as const) : []),
  ]);

  const evidence = report.evidence ?? [];
  const installEv = evidence.find(
    (e) => e.claim === "install_method" || e.claim === "bioconda_package",
  );
  const cmdEv = evidence.find((e) => e.claim === "run_command");
  const envPath = evidence.find((e) =>
    /(?:^|\/)(?:environment\.ya?ml|env\.ya?ml)$/i.test(e.path ?? ""),
  )?.path;
  const hasPyPkg = evidence.some((e) =>
    /(?:^|\/)(?:pyproject\.toml|setup\.py)$/i.test(e.path ?? ""),
  );
  const hasCMake = evidence.some((e) => /(?:^|\/)CMakeLists\.txt$/i.test(e.path ?? ""));
  const hasMakefile = evidence.some((e) => /(?:^|\/)Makefile$/i.test(e.path ?? ""));
  const hasFsaEvidence = evidence.some((e) => /\.(?:fsa|hid)$/i.test(e.path ?? ""));

  const rawDetectedCmd = (cmdEv?.text || report.run?.cmd || "")
    .trim()
    .replace(/^(?:\.\.\/)+/, "./");
  const hasUsableCmd = Boolean(
    rawDetectedCmd &&
      !rawDetectedCmd.startsWith("true") &&
      !isNonShellCommandSnippet(rawDetectedCmd),
  );
  const cmdExtMatch = rawDetectedCmd.match(/\.(vcf\.gz|vcf|tsv|csv|json|txt)\b/i);

  const outSpec = report.io_detail?.outputs?.[0];
  const outFile =
    outSpec?.resolved ||
    (outSpec?.format && outSpec.format !== "text"
      ? `results/sample.${outSpec.format}`
      : cmdExtMatch?.[1]
        ? `results/sample.${cmdExtMatch[1].toLowerCase()}`
        : "results/output.tsv");

  let installBlock: string;
  if (!missing.has("install") && installEv?.text) {
    installBlock = `# Detected in ${installEv.path}${installEv.line ? ` (line ${installEv.line})` : ""}:\n${installEv.text}`;
  } else if (envPath) {
    installBlock = `# TODO: confirm or complete the exact commands to build/install ${toolName}\nconda env create -f ${envPath}\nconda activate ${bin}${hasPyPkg ? "\npip install ." : ""}`;
  } else if (hasPyPkg) {
    installBlock = `# TODO: replace with the exact commands to install ${toolName}\npython3 -m venv .venv\nsource .venv/bin/activate\npip install .`;
  } else if (hasCMake) {
    installBlock = `# TODO: replace with the exact commands to compile ${toolName}\ncmake -B build -DCMAKE_BUILD_TYPE=Release\ncmake --build build -j2`;
  } else if (hasMakefile) {
    installBlock = `# TODO: replace with the exact commands to compile ${toolName}\nmake`;
  } else {
    installBlock = `# TODO: replace with the exact copyable commands to install or compile ${toolName} on Ubuntu 22.04\n# (for example: package/environment setup and build commands)`;
  }

  const cmdBlock =
    missing.has("command") || !hasUsableCmd
      ? hasFsaEvidence
        ? `# TODO: one concrete command-line invocation for a single sample:\n${bin} --input example/sample.fsa --out ${outFile}`
        : `# TODO: one concrete command for a single sample (no [optional] synopsis brackets):\n${bin} --bam example/sample.bam --ref hg38.fa --out ${outFile}`
      : rawDetectedCmd;

  const inputLine = hasFsaEvidence
    ? `- **Input**${missing.has("input") ? " *(TODO: declare expected input format)*" : ""}: Capillary electrophoresis signal files (\`.fsa\` / \`.hid\`).`
    : missing.has("input")
      ? `- **Input** *(TODO: declare sequencing platform, input format, and genome assembly)*: Aligned reads (\`BAM\` / \`FASTQ\`, \`hg38\`) and reference FASTA (\`hg38.fa\`). *(Optional: commit a small example slice under \`example/\` so anyone can run the command above out of the box.)*`
      : `- **Input**: Aligned reads (\`BAM\` / \`FASTQ\`, \`hg38\`) and reference FASTA (\`hg38.fa\`). *(Optional: committing a small test file under \`example/\` lets reviewers and STRhub Verified run the command above directly.)*`;

  const outputLine =
    missing.has("output") || !outSpec?.resolved
      ? `- **Output** *(TODO: name the output file explicitly)*: Writes \`${outFile}\`.`
      : `- **Output**: Writes \`${outFile}\`.`;

  return [
    `## Installation`,
    ``,
    "```bash",
    installBlock,
    "```",
    ``,
    `## Quick Start`,
    ``,
    "```bash",
    cmdBlock,
    "```",
    ``,
    inputLine,
    outputLine,
  ].join("\n");
}

const STEP1_DENIAL_RE =
  /^(.*?)(That does not mean the tool does not work\.?|Eso no significa que la herramienta no funcione\.?|Isso não significa que a ferramenta não funcione\.?)(.*)$/;

/** Splits out the "does not mean the tool does not work" denial so UI components
 *  can render it in bold without altering `step1For` text contracts. */
export function splitStep1Denial(body: string): { before: string; bold: string; after: string } | null {
  const m = body.match(STEP1_DENIAL_RE);
  if (!m) return null;
  return { before: m[1], bold: m[2], after: m[3] };
}
