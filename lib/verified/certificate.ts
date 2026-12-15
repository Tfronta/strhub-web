/**
 * The certificate's words for a report that predates the engine writing
 * them. Mirrors harness/certificate_text.py; keep the two in step. A report
 * that carries `certificate` is printed as it is when no translator is
 * supplied; when `t` is given, every summary, conclusion, scope, limitation,
 * and out-of-scope item is localized into the active UI language.
 */
import type { VerifiedCertificate, VerifiedReport } from "@/types/verified";
import { VERIFIED_LEVELS } from "@/types/verified";
import { anyRunExecuted, blockedBeforeInstall } from "./gate-state";

export const PURPOSE = "Evaluate whether the tool installs, runs end-to-end, and produces structurally valid output.";
export const EXEC_SCOPE = "Installation, execution, and output structure evaluation.";
export const NOT_EVALUATED = ["Genotype accuracy", "Concordance", "Forensic validity", "Regulatory compliance"];
export const SCOPE_STATEMENT =
  "Independent automated evaluation of reproducible execution. It checks whether the tool installs, runs end-to-end, and produces structurally valid output in a standardized environment.";
export const SCOPE_NOT =
  "This is not an analytical validation. Genotype accuracy, concordance, forensic suitability, and regulatory compliance are out of scope.";
export const DISCLAIMER =
  "Each result is a dated snapshot, verified on the tool's public repository at a pinned commit. STRhub does not store tool source code.";
export const OUT_OF_SCOPE = [
  "Genotype correctness or accuracy",
  "Concordance against known truth sets",
  "Sensitivity, specificity, or stutter performance",
  "Allele calling accuracy or forensic casework suitability",
  "Regulatory compliance or ISO accreditation",
  "Multi-laboratory or multi-dataset reproducibility",
];
export const LIMITATIONS = [
  "Single reference dataset slice per input type (not a multi-dataset benchmark)",
  "Single containerized environment (Docker / ubuntu-22.04)",
  "No comparative benchmarking or performance ranking across competing tools",
  "No truth-set comparison or ground-truth genotypes",
  "No genotype accuracy, allele-calling correctness, or concordance assessment",
  "No forensic casework suitability, clinical validation, or regulatory compliance (SWGDAM, ISFG, ISO/IEC 17025)",
];

const GATES = ["available", "installs", "runs", "io", "content"] as const;

type Translate = (key: string, params?: Record<string, string>) => string;

const VERDICT_REASON_EXACT: Record<string, string> = {
  "The tool installed and its run produced its documented output.":
    "verified.engineText.verdictReason.runs",
  "The tool installed and its run produced its documented output. STR locus content verified automatically.":
    "verified.engineText.verdictReason.runsContentVerified",
  "The tool installed and its run produced its documented output. Output generated; STR content not verified automatically.":
    "verified.engineText.verdictReason.runsContentUnverified",
  "The tool installed as documented, then exited with an error before producing its documented output.":
    "verified.engineText.verdictReason.installedThenRunFailed",
  "STRhub could not work out how to install or run this tool from its repository. The README does not say enough for a stranger to run it; each missing item is listed below.":
    "verified.engineText.verdictReason.readmeInsufficient",
  "STRhub could not work out how to install or run this tool from its repository. The README does not say enough for a stranger to run it.":
    "verified.engineText.verdictReason.readmeInsufficient",
  "STRhub could not work out how to install or run this tool from its repository. The repository documentation (README, linked docs, and build files) does not say enough for a stranger to run it; each missing item is listed below.":
    "verified.engineText.verdictReason.readmeInsufficient",
  "STRhub could not work out how to install or run this tool from its repository. The repository documentation (README, linked docs, and build files) does not say enough for a stranger to run it.":
    "verified.engineText.verdictReason.readmeInsufficient",
  "The pinned source could not be fetched.":
    "verified.engineText.verdictReason.sourceNotFetched",
  "The environment did not build from the declared install steps.":
    "verified.engineText.verdictReason.buildFailed",
  "The tool did not finish within the run's time limit, so it was stopped.":
    "verified.engineText.verdictReason.timeout",
  "The tool exited with an error before producing its documented output.":
    "verified.engineText.verdictReason.runFailed",
  "The tool ran to completion but produced no output in the documented format.":
    "verified.engineText.verdictReason.noOutput",
  "STRhub did not attempt a run it could attribute to the tool.":
    "verified.engineText.verdictReason.notAttributed",
  "No repository document shows an installation this profile can transcribe literally; no missing step, dependency or choice was supplied by STRhub.":
    "verified.engineText.verdictReason.noCopyableInstall",
  "The repository ships a .dockerignore, which would change what the evaluator's carrier copies.":
    "verified.engineText.verdictReason.dockerignoreUnsupported",
  "The repository uses submodules, which this profile does not fetch.":
    "verified.engineText.verdictReason.submodulesUnsupported",
  "More than one installation is documented with the same steps; STRhub does not choose between them.":
    "verified.engineText.verdictReason.multipleInstalls",
  "This evaluator cannot establish that the cited command reads the declared reference input; no config or input list was rewritten to make it do so.":
    "verified.engineText.verdictReason.inputNotSubstituted",
  "This evaluator cannot establish that the cited command reads the declared reference input; no config or input list was rewritten to make it do so. A read-file argument is outside the closed input substitution table. Automatic verification stopped at this scope boundary without executing or faulting the software.":
    "verified.engineText.verdictReason.inputNotSubstitutedReadFile",
  "The documented command reads a file that neither the repository nor STRhub holds, so the command was not run.":
    "verified.engineText.verdictReason.documentedFileMissing",
  "Counting platform mentions does not establish which shared dataset this procedure reads.":
    "verified.engineText.verdictReason.platformUnproven",
  "Sequencing platform is undeclared in the documentation; no reference dataset was assigned automatically.":
    "verified.engineText.verdictReason.platformUndeclared",
  "STRhub holds no reference sample of the kind this procedure reads, and the repository ships no example to run, so nothing was executed.":
    "verified.engineText.verdictReason.noReferenceSample",
};

const VERDICT_SUFFIXES: [string, string][] = [
  [
    " The installed program starts: it answers --help.",
    "verified.engineText.verdictSuffix.startsPass",
  ],
  [
    " The installed program does not start: --help fails.",
    "verified.engineText.verdictSuffix.startsFail",
  ],
  [
    " The repository's own documented example ran and produced its output.",
    "verified.engineText.verdictSuffix.examplePass",
  ],
  [
    " The repository's own documented example ran on its shipped data.",
    "verified.engineText.verdictSuffix.exampleRanShipped",
  ],
];

export function localizeVerdictReason(
  reason: string | undefined,
  t: Translate,
): string | undefined {
  if (!reason) return undefined;
  let core = reason.trim();
  const suffixKeys: string[] = [];

  for (const [suffix, key] of VERDICT_SUFFIXES) {
    if (core.endsWith(suffix)) {
      core = core.slice(0, -suffix.length).trim();
      suffixKeys.unshift(key);
    }
  }

  let translatedCore = core;
  const exactKey = VERDICT_REASON_EXACT[core];
  if (exactKey) {
    const candidate = t(exactKey);
    if (candidate !== exactKey) translatedCore = candidate;
  } else {
    const mRaisedTimeout = core.match(
      /^The tool raised (.+), then did not finish within the run's time limit, so it was stopped\.$/,
    );
    const mRaised = core.match(
      /^The tool raised (.+) before producing its documented output\.$/,
    );
    const mLimits = core.match(
      /^STRhub could not complete a way to run this tool: (.+)\.$/,
    );
    const mInfra = core.match(
      /^STRhub's own infrastructure failed before the tool could be tested \((.+)\)\. Nothing here is a finding about the software; the run has to be repeated\.$/,
    );
    const mOutOfScope = core.match(
      /^The tool needs something the automated runner cannot provide: (.+)\. A manual verification can cover it\.$/,
    );
    const mProposal = core.match(
      /^The proposed way of running this tool did not work \((.+)\)\. That may be the proposal rather than the tool: a maintainer-supplied command would settle it\.$/,
    );
    const mStepOutside = core.match(
      /^An installation step is outside this profile \((.+), line (\d+): `(.+)`\); STRhub does not interpret, complete or skip it\.$/,
    );
    const mStepLeaves = core.match(
      /^An installation step leaves the repository \((.+), line (\d+): `(.+)`\)\.$/,
    );
    const mStepDir = core.match(
      /^An installation step enters a directory the commit does not hold \((.+), line (\d+): `(.+)`\)\.$/,
    );
    const mStepFile = core.match(
      /^An installation step reads a file the commit does not hold \((.+), line (\d+): `(.+)`\)\.$/,
    );
    const mScopeBoundary = core.match(
      /^Automatic verification reached an evaluator scope boundary \((.+)\); this run does not fault the software\.$/,
    );
    const mInputScope = core.match(
      /^This evaluator cannot establish that the cited command reads the declared reference input; no config or input list was rewritten to make it do so\.\s*(.+?)\s*Automatic verification stopped at this scope boundary without executing or faulting the software\.$/,
    );

    if (mRaisedTimeout) {
      translatedCore = t("verified.engineText.verdictReason.raisedTimeout", {
        err: mRaisedTimeout[1],
      });
    } else if (mRaised) {
      translatedCore = t("verified.engineText.verdictReason.raised", {
        err: mRaised[1],
      });
    } else if (mLimits) {
      translatedCore = t("verified.engineText.verdictReason.incompleteRecipe", {
        detail: mLimits[1],
      });
    } else if (mInfra) {
      translatedCore = t("verified.engineText.verdictReason.infraFailed", {
        fault: mInfra[1],
      });
    } else if (mOutOfScope) {
      translatedCore = t("verified.engineText.verdictReason.outOfScope", {
        what: mOutOfScope[1],
      });
    } else if (mProposal) {
      translatedCore = t("verified.engineText.verdictReason.proposalFailed", {
        ids: mProposal[1],
      });
    } else if (mStepOutside) {
      translatedCore = t("verified.engineText.verdictReason.installStepOutside", {
        file: mStepOutside[1],
        line: mStepOutside[2],
        cmd: mStepOutside[3],
      });
    } else if (mStepLeaves) {
      translatedCore = t("verified.engineText.verdictReason.installStepLeavesRepo", {
        file: mStepLeaves[1],
        line: mStepLeaves[2],
        cmd: mStepLeaves[3],
      });
    } else if (mStepDir) {
      translatedCore = t("verified.engineText.verdictReason.installStepMissingDir", {
        file: mStepDir[1],
        line: mStepDir[2],
        cmd: mStepDir[3],
      });
    } else if (mStepFile) {
      translatedCore = t("verified.engineText.verdictReason.installStepMissingFile", {
        file: mStepFile[1],
        line: mStepFile[2],
        cmd: mStepFile[3],
      });
    } else if (mScopeBoundary) {
      translatedCore = t("verified.engineText.verdictReason.scopeBoundary", {
        limit: mScopeBoundary[1],
      });
    } else if (mInputScope) {
      translatedCore = t("verified.engineText.verdictReason.inputNotSubstitutedScope", {
        detail: mInputScope[1],
      });
    }
  }

  const translatedSuffixes = suffixKeys
    .map((k) => {
      const s = t(k);
      return s !== k ? ` ${s}` : "";
    })
    .join("");

  return `${translatedCore}${translatedSuffixes}`;
}

function localizeBaseEnvDescription(base: string, t: Translate): string {
  const mConstMf = base.match(
    /^constant baseline (\S+), noninteractive apt-get update, (.+?); Miniforge (.+)$/,
  );
  if (mConstMf) {
    const val = t("verified.engineText.caveats.baseConstantMiniforge", {
      img: mConstMf[1],
      pkgs: mConstMf[2],
      miniforge: mConstMf[3],
    });
    if (val !== "verified.engineText.caveats.baseConstantMiniforge") return val;
  }
  const mConst = base.match(
    /^constant baseline (\S+), noninteractive apt-get update, (.+)$/,
  );
  if (mConst) {
    const val = t("verified.engineText.caveats.baseConstant", {
      img: mConst[1],
      pkgs: mConst[2],
    });
    if (val !== "verified.engineText.caveats.baseConstant") return val;
  }
  return base;
}

export function localizeRecommendationItem(item: string, t: Translate): string {
  if (
    item ===
    "The repository ships no example input. A small example the documented command can read, with the output it should produce, would let any user reproduce the run without outside data."
  ) {
    const val = t("verified.engineText.recommendations.noExampleInput");
    if (val !== "verified.engineText.recommendations.noExampleInput") return val;
  }
  const mRefAsm =
    item.match(
      /^The documented command reads a reference genome and the README does not say which assembly; this run supplied (.+)\. Naming the expected assembly in the README avoids mismatches\.$/,
    ) ??
    item.match(
      /^The documented command reads a reference genome and the README does not say which assembly it expects\. STRhub mounted (.+?); stating the assembly would remove the guess\.$/,
    );
  if (mRefAsm) {
    const val = t("verified.engineText.recommendations.noRefAssembly", {
      assembly: mRefAsm[1],
    });
    if (val !== "verified.engineText.recommendations.noRefAssembly") return val;
  }
  const mExtCat = item.match(
    /^The documented command reads an external target-regions or variant-catalog file \((.+) schema\)\. Shipping a small default or example catalog alongside the code would make the documented command self-contained\.$/,
  );
  if (mExtCat) {
    const val = t("verified.engineText.recommendations.externalCatalog", {
      schema: mExtCat[1],
    });
    if (val !== "verified.engineText.recommendations.externalCatalog") return val;
  }
  return item;
}

export function effectiveNeededBeyondRepo(
  report: VerifiedReport,
  t: Translate,
): string[] {
  let raw = [...(report.needed_beyond_repo ?? [])];
  if (report.assisted_run?.passed) {
    const vc = report.assisted_run.verified_commands;
    let hasTestData = false;
    raw = raw.map((item) => {
      if (item.startsWith("Test data:")) {
        hasTestData = true;
        return "Test data: no sample from the repository was used, so a public reference sample stood in.";
      }
      if (item.startsWith("A base environment for the documented installation:")) {
        const bits: string[] = [];
        if (vc?.install?.some((c) => /^(?:conda|mamba)\b/.test(c))) {
          bits.push("Miniforge (conda/mamba)");
        }
        if (vc?.extra_apt?.length) bits.push(`Ubuntu build packages (${vc.extra_apt.join(", ")})`);
        if (vc?.git_https_rewrite) bits.push("HTTPS Git URL rewrite for public GitHub dependencies");
        if (vc?.init_submodules) bits.push("initialized Git submodules");
        if (vc?.install?.some((c) => c.includes("pip install"))) {
          bits.push("Python package installation in the active environment");
        }
        const detail = bits.length > 0 ? bits.join(", ") : "Ubuntu 22.04 baseline tools";
        return `Base environment and assisted adjustments: STRhub ran the assisted verification on Ubuntu 22.04 with ${detail}. Unpinned system and package versions can vary over time.`;
      }
      return item;
    });
    if (!hasTestData) {
      raw.unshift("Test data: no sample from the repository was used, so a public reference sample stood in.");
    }
    if (
      vc?.run?.includes("/data/ref/") &&
      !raw.some((x) => x.toLowerCase().includes("reference genome"))
    ) {
      raw.push(
        "A reference genome (GRCh38 / hg38): the command names one, and STRhub supplied the public reference copy.",
      );
    }
  }
  return raw.map((item) => localizeNeededItem(item, t));
}

export function localizeNeededItem(item: string, t: Translate): string {
  const exact: Record<string, string> = {
    "A regions configuration file, supplied with the submission rather than taken from the repository.":
      "verified.engineText.needed.regionsSubmitted",
    "Test data: no sample from the repository was used, so a public reference sample stood in.":
      "verified.engineText.needed.referenceDataUsed",
    "Test data: no sample from the repository was used; STRhub executed the assisted verification run using its public reference sample.":
      "verified.engineText.needed.referenceDataUsedAssisted",
    "Test data: a public reference sample was selected, but was not executed because installation did not complete.":
      "verified.engineText.needed.referenceDataSelectedNotRun",
    "A container environment, built from the tool's declared install steps rather than from a recipe the repository ships.":
      "verified.engineText.needed.envGenerated",
    "A container environment, supplied with the submission.":
      "verified.engineText.needed.envSubmitted",
    'A container environment and a command written by STRhub, not taken from the repository\'s instructions; what they do differently is listed under "What STRhub had to do to run this tool".':
      "verified.engineText.needed.curatedRecipe",
  };
  if (exact[item]) {
    const val = t(exact[item]);
    if (val !== exact[item]) return val;
  }
  const mBase = item.match(
    /^A base environment for the documented installation: STRhub ran the repository's install commands unchanged on (.+)\. Base-image and package versions are not frozen by the commands\.$/,
  );
  if (mBase) {
    const val = t("verified.engineText.needed.baseEnvDocumented", {
      base: localizeBaseEnvDescription(mBase[1], t),
    });
    if (val !== "verified.engineText.needed.baseEnvDocumented") return val;
  }
  const mBaseAssisted = item.match(
    /^Base environment and assisted adjustments: STRhub ran the assisted verification on Ubuntu 22\.04 with (.+)\. Unpinned system and package versions can vary over time\.$/,
  );
  if (mBaseAssisted) {
    const val = t("verified.engineText.needed.baseEnvAssisted", {
      detail: mBaseAssisted[1],
    });
    if (val !== "verified.engineText.needed.baseEnvAssisted") return val;
  }
  const mRef = item.match(
    /^A reference genome \((.+)\): the command names one, and STRhub (?:supplied the public reference copy|mounted the public copy at .+)\.$/,
  );
  if (mRef) {
    const val = t("verified.engineText.needed.referenceGenomeMounted", {
      assembly: mRef[1],
    });
    if (val !== "verified.engineText.needed.referenceGenomeMounted") return val;
  }
  const mRegionsCat = item.match(
    /^A target-regions catalog \((.+) layout\): the documented command reads a locus definition file, and STRhub mounted its shared reference panel catalog matching the documented schema\.$/,
  );
  if (mRegionsCat) {
    const val = t("verified.engineText.needed.regionsCatalogMounted", {
      layout: mRegionsCat[1],
    });
    if (val !== "verified.engineText.needed.regionsCatalogMounted") return val;
  }
  return item;
}

export function localizeCaveatItem(item: string, t: Translate): string {
  let m: RegExpMatchArray | null;

  if (
    (m = item.match(
      /^Environment: generated by STRhub from the repository's (.+) \((.+)\), at the pinned commit\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.envGenerated", {
      source: m[1],
      method: m[2],
    });
  }
  if (
    (m = item.match(
      /^Input: the README documents (.+) \(line (\d+)\); this run used STRhub's (\S+) reference data\. The author recommends (.+) \(line (\d+): "(.+)"\)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputWithAuthorRec", {
      docFormat: m[1],
      line: m[2],
      dataset: m[3],
      recFormat: m[4],
      recLine: m[5],
      quote: m[6],
    });
  }
  if (
    (m = item.match(
      /^Input: the README documents (.+) \(line (\d+)\); this run used STRhub's (\S+) reference data\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputUsed", {
      docFormat: m[1],
      line: m[2],
      dataset: m[3],
    });
  }
  if (
    (m = item.match(
      /^Panel: the loci file the documented command reads, shipped in the repository, lists coordinates inside STRhub's medical STR slice and none inside the forensic one; this run used the medical slice of the same sample \((.+)\)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.medicalPanelUsed", { dataset: m[1] });
  }
  if (
    (m = item.match(
      /^Panel: the shipped loci catalog \((.+)\) overlaps (\d+) loci in STRhub's medical STR slice and 0 in the forensic slice; this plan selects STRhub's (.+) reference data\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.medicalCatalogMatched", {
      file: m[1],
      count: m[2],
      dataset: m[3],
    });
  }
  if (
    (m = item.match(
      /^The output directory the command writes into \((.+)\) was created first\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.outputDirCreated", { dir: m[1] });
  }
  if (
    (m = item.match(
      /^(\d+) input path\(s\) in the README command replaced with (.+)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputPathsReplaced", {
      n: m[1],
      path: m[2],
    });
  }
  if (
    (m = item.match(
      /^(\d+) input placeholder\(s\) in the README command replaced with (.+)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputPlaceholdersReplaced", {
      n: m[1],
      path: m[2],
    });
  }
  if (
    (m = item.match(
      /^(\d+) reference FASTA path\(s\) replaced with (.+)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.refPathsReplaced", {
      n: m[1],
      path: m[2],
    });
  }
  if ((m = item.match(/^(\d+) BED path\(s\) replaced with (.+)\.$/))) {
    return t("verified.engineText.caveats.bedPathsReplaced", {
      n: m[1],
      path: m[2],
    });
  }
  if (
    item ===
    "Run command: the README's own command, rewritten to STRhub's mounts; everything it created was captured as output."
  ) {
    return t("verified.engineText.caveats.runCmdReadme");
  }
  if (
    (m = item.match(
      /^Run command: the one documented in (.+) \(line (\d+)\), rewritten to STRhub's mounts; everything it created was captured as output\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.runCmdDoc", {
      file: m[1],
      line: m[2],
    });
  }
  if (
    (m = item.match(
      /^Regions: STRhub's ready-made (\S+) file for the dataset's panel loci \(STRhub records the \S+ layout for a program of this name\)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.regionsReadyMade", { layout: m[1] });
  }
  if (
    item ===
    "A comma-separated input list in the documented command was reduced to its first file."
  ) {
    return t("verified.engineText.caveats.commaInputReduced");
  }
  if (
    (m = item.match(
      /^'(.+)' run as '(.+)' from the PATH: the build puts it there, not in the directory the documentation runs it from\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.runFromPath", {
      orig: m[1],
      bin: m[2],
    });
  }
  if (
    (m = item.match(
      /^'str8rzr' config placeholder resolved to (.+) \(matches the dataset's ForenSeq kit\)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.str8rzrConfig", { config: m[1] });
  }
  if (
    (m = item.match(
      /^Environment: (?:STRhub transcribed the documented installation commands unchanged into its own|documented install transcribed unchanged into STRhub's) carrier \((.+)\)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.envTranscribed", {
      base: localizeBaseEnvDescription(m[1], t),
    });
  }
  if (
    (m = item.match(
      /^Environment: STRhub transcribed the documented installation commands unchanged into its own carrier; its preparation \((.+)\) supplies the inputs only\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.envTranscribedPrepInputs", { file: m[1] });
  }
  if (
    (m = item.match(
      /^Environment: prepared by STRhub by hand \((.+)\); every step is listed in the report\. The command is the repository's own\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.envPreparedByHand", { file: m[1] });
  }
  if (
    item ===
    "Environment: no proven installation profile; STRhub did not manufacture installation steps."
  ) {
    return t("verified.engineText.caveats.envNoProfile");
  }
  if (
    item ===
    "Environment: no proven installation profile; STRhub did not manufacture installation steps. STRhub does not build a Dockerfile shipped in a repository."
  ) {
    return t("verified.engineText.caveats.envNoProfileDockerfile");
  }
  if (
    (m = item.match(
      /^Input: the README documents (.+?) \(line (\d+)\); this plan selects STRhub's (\S+) reference data\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputUsed", {
      docFormat: m[1],
      line: m[2],
      dataset: m[3],
    });
  }
  if (
    (m = item.match(
      /^Input: the README documents (.+?) \(line (\d+)\); this plan selects STRhub's (\S+) reference data\. The author recommends (.+?) \(line (\d+): "(.+)"\)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputWithAuthorRec", {
      docFormat: m[1],
      line: m[2],
      dataset: m[3],
      recFormat: m[4],
      recLine: m[5],
      quote: m[6],
    });
  }
  if (
    (m = item.match(
      /^Input: the documented command takes (BAM|FASTQ) \((.+), line (\d+)\); (?:no sentence says so, so the command is what was read|the input format was inferred from this invocation)\. This plan selects STRhub's (\S+) reference data\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputFromCommand", {
      kind: m[1],
      file: m[2],
      line: m[3],
      dataset: m[4],
    });
  }
  if (
    (m = item.match(
      /^Input: STRhub's preparation selects its (\S+) reference data(?: and its loci in the (\S+) layout)?\.$/,
    ))
  ) {
    return m[2]
      ? t("verified.engineText.caveats.inputPreparedWithRegions", {
          dataset: m[1],
          layout: m[2],
        })
      : t("verified.engineText.caveats.inputPrepared", { dataset: m[1] });
  }
  if (
    (m = item.match(
      /^Input: (?:no sentence in the README says what the tool takes; (\S+) is only a guess from mentions; it is not authorization to execute|the automated profile did not establish a complete compatible input contract; (\S+) was detected, but this is not sufficient authorization to execute)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.inputGuessed", { dataset: m[1] ?? m[2] });
  }
  if (
    item ===
    "Run command: the README's own command, rewritten to STRhub's mounts; the capture wrapper is planned only if the procedure review passes."
  ) {
    return t("verified.engineText.caveats.runCmdReadme");
  }
  if (
    (m = item.match(
      /^Run command: the one documented in (.+) \(line (\d+)\), rewritten to STRhub's mounts; the capture wrapper is planned only if the procedure review passes\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.runCmdDoc", {
      file: m[1],
      line: m[2],
    });
  }
  if (
    (m = item.match(
      /^Run command: the one documented on the wiki \((.+), line (\d+)\), rewritten to STRhub's mounts; the capture wrapper is planned only if the procedure review passes\. A wiki is not versioned with the code: it was read as it is today\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.runCmdWiki", {
      file: m[1],
      line: m[2],
    });
  }
  if (
    item ===
    "Evaluator limitation: a possible prerequisite was discovered but was not automatically chained."
  ) {
    return t("verified.engineText.caveats.prerequisiteNotChained");
  }
  if (
    item ===
    "Evaluator limitation: a read-file argument is outside the closed input substitution table."
  ) {
    return t("verified.engineText.caveats.readFileOutsideTable");
  }
  if (
    (m = item.match(
      /^(read_path|reference_path|regions_path|sample_list|library_list): (.+) -> (.+)\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.substMapping", {
      role: m[1],
      orig: m[2],
      repl: m[3],
    });
  }
  if (
    (m = item.match(
      /^File: the documented command reads (\S+) \((?:after|in) (\S+)\), which is neither in the repository at this commit nor in STRhub's reference dataset\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.missingDocumentedFile", {
      file: m[1],
      flag: m[2],
    });
  }
  if (
    (m = item.match(
      /^Regions catalog: STRhub supplied its shared '(.+)' locus catalog \(\/data\/in\/regions\.\*\) matching the schema documented by upstream\.$/,
    ))
  ) {
    return t("verified.engineText.caveats.regionsCatalogSupplied", {
      layout: m[1],
    });
  }

  return item;
}

export function localizeReadmeGap(
  gap: { item: string; text: string },
  t: Translate,
): string {
  const key = `verified.engineText.readmeGaps.${gap.item}`;
  const translated = t(key);
  return translated !== key ? translated : gap.text;
}

export function localizeBlocker(
  blocker: { code: string; what: string },
  t: Translate,
): string {
  const fromReason = localizeVerdictReason(blocker.what, t);
  if (fromReason && fromReason !== blocker.what) return fromReason;
  const whatKey = `verified.engineText.blockers.${blocker.code}.what`;
  const what = t(whatKey);
  return what !== whatKey ? what : blocker.what;
}

function buildLocalizedConclusion(
  report: VerifiedReport,
  t: Translate,
  language?: "es" | "en" | "pt",
): { title: string; body: string }[] {
  if (blockedBeforeInstall(report)) {
    return [{
      title: t("verified.certificate.conclusion.blockedTitle"),
      body: t("verified.certificate.conclusion.blockedBody"),
    }];
  }
  const buildFailedReviewed =
    report.procedure_review?.install_ready === true &&
    report.gates?.available === true &&
    report.gates?.installs === false &&
    report.verdict?.code === "fails";
  if (report.procedure_validation && (
    !report.procedure_validation.valid ||
    (report.procedure_review?.may_say_runs !== true && !buildFailedReviewed) ||
    ["strhub", "strhub_infra", "scope"].includes(report.verdict?.basis ?? "") ||
    (report.verdict?.code !== "runs" && report.verdict?.code !== "fails")
  )) {
    const rawItems = report.certificate?.conclusion ?? [];
    return rawItems.map((it) => {
      if (it.title === "Procedure not established") {
        return {
          title: t("verified.certificate.conclusion.procNotEstablishedTitle"),
          body: t("verified.certificate.conclusion.procNotEstablishedBody"),
        };
      }
      if (it.title === "Observations retained") {
        return {
          title: t("verified.certificate.conclusion.obsRetainedTitle"),
          body: t("verified.certificate.conclusion.obsRetainedBody"),
        };
      }
      if (it.title === "Reproducibility not established") {
        return {
          title: t("verified.certificate.conclusion.reproNotEstablishedTitle"),
          body: t("verified.certificate.conclusion.reproNotEstablishedBody"),
        };
      }
      if (it.title === "Automated verification with adjustments") {
        const nAdj = String(report.assisted_run?.adjustments?.length ?? 1);
        return {
          title: t("verified.certificate.conclusion.assistedTitle"),
          body: t("verified.certificate.conclusion.assistedBody", { count: nAdj }),
        };
      }
      if (it.title.startsWith("Verdict:") && report.verdict?.code) {
        const vTitleKey = `verified.trial.verdict.${report.verdict.code}`;
        const vTitle = t(vTitleKey) !== vTitleKey ? t(vTitleKey) : report.verdict.title;
        return {
          title: t("verified.certificate.conclusion.verdictTitle", { verdict: vTitle }),
          body: localizeVerdictReason(it.body, t) ?? it.body,
        };
      }
      return it;
    });
  }
  const toolDisplay = `${report.tool.name}${report.tool.version ? ` ${report.tool.version}` : ""}`.trim();
  const isManual =
    report.instrument === "curated" ||
    report.environment?.source === "prepared" ||
    Boolean(report.preparation);
  const where = isManual
    ? t("verified.certificate.conclusion.whereManual")
    : t("verified.certificate.conclusion.whereClean");

  const gates = report.gates ?? {
    available: false,
    installs: false,
    runs: false,
    io: false,
    content: false,
  };

  const aPassed = Boolean(report.assisted_run?.passed);
  const ran = gates.runs
    ? {
        title: t("verified.certificate.conclusion.runsTitle", {
          tool: toolDisplay,
        }),
        body: t("verified.certificate.conclusion.runsBody", {
          tool: toolDisplay,
          where,
        }),
      }
    : gates.installs
      ? aPassed
        ? {
            title: t("verified.certificate.conclusion.notRunsAssistedTitle", {
              tool: toolDisplay,
            }),
            body: t("verified.certificate.conclusion.notRunsAssistedBody", {
              tool: toolDisplay,
              where,
            }),
          }
        : {
            title: t("verified.certificate.conclusion.notRunsTitle", {
              tool: toolDisplay,
            }),
            body: t("verified.certificate.conclusion.notRunsBody", {
              tool: toolDisplay,
              where,
            }),
          }
      : aPassed
        ? {
            title: t("verified.certificate.conclusion.notInstallsAssistedTitle", {
              tool: toolDisplay,
            }),
            body: t("verified.certificate.conclusion.notInstallsAssistedBody", {
              tool: toolDisplay,
            }),
          }
        : {
            title: t("verified.certificate.conclusion.notInstallsTitle", {
              tool: toolDisplay,
            }),
            body: t("verified.certificate.conclusion.notInstallsBody", {
              tool: toolDisplay,
            }),
          };

  const aGates = aPassed ? report.assisted_run?.gates : undefined;
  const stats =
    report.content_detail?.outputs?.[0]?.stats ??
    (aPassed ? report.assisted_run?.content_detail?.outputs?.[0]?.stats : undefined);
  const nLoci = String(stats?.distinct_str_loci ?? stats?.distinct_loci ?? 0);
  const rawFmt = (
    report.io_detail?.outputs?.[0]?.format ??
    (aPassed ? report.assisted_run?.io_detail?.outputs?.[0]?.format : undefined) ??
    ""
  ).trim().toUpperCase();
  const fmt = rawFmt && rawFmt !== "—" ? `${rawFmt} ` : "";

  const produced = (gates.content || aGates?.content)
    ? {
        title: t("verified.certificate.conclusion.plausibleTitle"),
        body: t("verified.certificate.conclusion.plausibleBody", {
          format: fmt,
          loci: nLoci,
        }),
      }
    : (gates.io || aGates?.io)
      ? {
          title: t("verified.certificate.conclusion.ioTitle"),
          body: t("verified.certificate.conclusion.ioBody", { format: fmt }),
        }
      : {
          title: t("verified.certificate.conclusion.noOutputTitle"),
          body: t("verified.certificate.conclusion.noOutputBody"),
        };

  const items: { title: string; body: string }[] = [ran];

  const loc = language ? report.i18n?.[language] : undefined;
  if (report.verdict?.code && (loc?.reason || report.verdict?.reason)) {
    const vTitleKey = `verified.trial.verdict.${report.verdict.code}`;
    const vTitle = t(vTitleKey) !== vTitleKey ? t(vTitleKey) : report.verdict.title;
    const vReason =
      loc?.reason ||
      localizeVerdictReason(report.verdict.reason, t) ||
      report.verdict.reason;
    items.push({
      title: t("verified.certificate.conclusion.verdictTitle", {
        verdict: vTitle,
      }),
      body: vReason,
    });
  }

  if (aPassed && report.assisted_run) {
    items.push({
      title: t("verified.certificate.conclusion.assistedTitle"),
      body: t("verified.certificate.conclusion.assistedBody", {
        count: String(report.assisted_run.adjustments?.length ?? 1),
      }),
    });
  }

  items.push(produced);

  const td = report.repo_test_data;
  const hasAssignedReferenceDataset = Boolean(
    report.input_contract?.type ||
      report.assisted_run?.dataset_used ||
      report.datasets?.some(
        (d) => d.leg === "external" && Boolean(d.type || d.dataset),
      ),
  );
  if (!gates.installs && !aPassed) {
    if (!td?.known) {
      items.push(
        hasAssignedReferenceDataset
          ? {
              title: t("verified.certificate.conclusion.refInputNotRunTitle"),
              body: t("verified.certificate.conclusion.refInputNotRunBody"),
            }
          : {
              title: t("verified.certificate.conclusion.refInputNotAssignedTitle"),
              body: t("verified.certificate.conclusion.refInputNotAssignedBody"),
            },
      );
    } else if (td.present) {
      items.push({
        title: t("verified.certificate.conclusion.repoDataNotUsedTitle"),
        body: t(
          hasAssignedReferenceDataset
            ? "verified.certificate.conclusion.repoDataNotUsedNotRunBody"
            : "verified.certificate.conclusion.repoDataNotUsedNoDatasetBody",
          { count: String(td.count ?? 0) },
        ),
      });
    } else {
      items.push({
        title: t("verified.certificate.conclusion.noDemoDataTitle"),
        body: t(
          hasAssignedReferenceDataset
            ? "verified.certificate.conclusion.noDemoDataNotRunBody"
            : "verified.certificate.conclusion.noDemoDataNoDatasetBody",
          { tool: report.tool.name },
        ),
      });
    }
    items.push({
      title: t("verified.certificate.conclusion.reproBuildAttemptTitle"),
      body: t("verified.certificate.conclusion.reproBuildAttemptBody"),
    });
  } else {
    if (!td?.known) {
      items.push({
        title: t("verified.certificate.conclusion.refInputTitle"),
        body: t("verified.certificate.conclusion.refInputBody"),
      });
    } else if (td.present) {
      items.push({
        title: t("verified.certificate.conclusion.repoDataNotUsedTitle"),
        body: t("verified.certificate.conclusion.repoDataNotUsedBody", {
          count: String(td.count ?? 0),
        }),
      });
    } else {
      items.push({
        title: t("verified.certificate.conclusion.noDemoDataTitle"),
        body: t("verified.certificate.conclusion.noDemoDataBody", {
          tool: report.tool.name,
        }),
      });
    }
    items.push({
      title: t("verified.certificate.conclusion.reproTitle"),
      body: t("verified.certificate.conclusion.reproBody"),
    });
  }

  const fixNote = (loc?.proposed_fix_note || report.preparation?.proposed_fix_note || report.preparation?.fork_note || "").trim();
  if (isManual && fixNote) {
    items.push({
      title: t("verified.certificate.conclusion.manualFixTitle"),
      body: fixNote,
    });
  }

  return items;
}

/** The block the report carries, or the same texts assembled for an older one. */
export function certificateOf(
  report: VerifiedReport,
  label: string,
  t?: Translate,
  language?: "es" | "en" | "pt",
): VerifiedCertificate {
  if (!t) {
    if (report.certificate?.schema) return report.certificate;
    const reached = (VERIFIED_LEVELS[report.level] ?? VERIFIED_LEVELS.none).label;
    const passed = GATES.filter((g) => report.gates?.[g]).length;
    return {
      schema: "strhub-verified/certificate/fallback",
      label,
      reached,
      summary: {
        purpose: PURPOSE,
        result: label,
        reached: `${reached}, ${passed}/${GATES.length} gates passed`,
        ...(report.verdict?.reason ? { why: report.verdict.reason } : {}),
        scope: EXEC_SCOPE,
        not_evaluated: NOT_EVALUATED,
      },
      conclusion: [],
      out_of_scope: OUT_OF_SCOPE,
      limitations: LIMITATIONS,
      scope: { statement: SCOPE_STATEMENT, not: SCOPE_NOT, disclaimer: DISCLAIMER },
    };
  }

  const levelKey = `verified.level.${report.level}`;
  const localizedLevel = t(levelKey);
  const reached =
    localizedLevel && localizedLevel !== levelKey
      ? localizedLevel
      : (VERIFIED_LEVELS[report.level] ?? VERIFIED_LEVELS.none).label;
  const passed = GATES.filter((g) => report.gates?.[g]).length;
  const gatesPassed = t("verified.summary.gatesPassed", {
    passed: String(passed),
    total: String(GATES.length),
  });
  const base = report.certificate;
  const rawWhy = base?.summary?.why ?? report.verdict?.reason;
  const why = localizeVerdictReason(rawWhy, t);

  return {
    schema: base?.schema ?? "strhub-verified/certificate/fallback",
    label,
    reached,
    summary: {
      purpose: t("verified.certificate.text.purpose"),
      result: label,
      reached: `${reached}, ${gatesPassed}`,
      ...(why ? { why } : {}),
      scope: t("verified.certificate.text.execScope"),
      not_evaluated: [
        t("verified.whatVerified.accuracy"),
        t("verified.whatVerified.concordance"),
        t("verified.whatVerified.forensicValidity"),
        t("verified.whatVerified.regulatory"),
      ],
    },
    conclusion: buildLocalizedConclusion(report, t, language),
    out_of_scope: [
      t("verified.certificate.outOfScopeItems.item1"),
      t("verified.certificate.outOfScopeItems.item2"),
      t("verified.certificate.outOfScopeItems.item3"),
      t("verified.certificate.outOfScopeItems.item4"),
      t("verified.certificate.outOfScopeItems.item5"),
      t("verified.certificate.outOfScopeItems.item6"),
    ],
    limitations: [
      t("verified.certificate.limitationItems.item1"),
      t("verified.certificate.limitationItems.item2"),
      t("verified.certificate.limitationItems.item3"),
      t("verified.certificate.limitationItems.item4"),
      t("verified.certificate.limitationItems.item5"),
      t("verified.certificate.limitationItems.item6"),
      t("verified.certificate.limitationItems.item7"),
      ...(anyRunExecuted(report) || report.assisted_run?.passed
        ? []
        : [t("verified.certificate.limitationItems.itemNotExecuted")]),
    ],
    scope: {
      statement: t("verified.trial.scope1"),
      not: t("verified.trial.scope2"),
      disclaimer: t("verified.disclaimer"),
    },
  };
}
