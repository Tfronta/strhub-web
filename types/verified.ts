/**
 * Types for the STRhub Verified attestations consumed by the read-only dashboard.
 *
 * Source of truth is the strhub-verified engine, which publishes static JSON to
 * its `gh-pages` branch:
 *   - index.json        → VerifiedIndex (compact catalogue, one entry per tool)
 *   - <slug>.json        → VerifiedReport (full attestation)
 *
 * The dashboard only READS these files; it never stores tool source code.
 */

export type VerifiedLevel =
  | "none"
  | "available"
  | "installs"
  | "runs"
  | "io"
  | "content";

/** Compact state of a verification matrix leg in index.json. */
export type LegState = "pass" | "fail" | "na" | null;

/**
 * Which instrument produced a run (the engine's docs/PLAN-Documented-Is-The-
 * Badge.md). `documented`: the repository's own instructions, read off the
 * README and the tree at the pinned commit; `maintainer`: a recipe the tool's
 * maintainer submitted, which is documentation in another format; `curated`:
 * a recipe a third party (STRhub, for the tools it filled the catalogue with)
 * wrote by hand. Only the first two may stand behind the badge — it claims
 * "installs and runs from its public source" — and a curated run is a note
 * under the documented result, never in its place.
 */
export type VerifiedInstrument = "documented" | "maintainer" | "curated";

/**
 * One thing a curated recipe does that the repository's instructions do not:
 * a departure from the README a first-time user would have to discover, and
 * so a recommendation to the author.
 */
export interface VerifiedWorkaround {
  what: string;
  instead_of: string;
  why?: string;
}

/** The one sentence for a reader who does not program (harness/verdict.py). */
export type VerifiedVerdictCode = "runs" | "fails" | "undetermined" | "out_of_scope";

/** Execution stage where a non-passing run stopped (Phase 2a contract). */
export type VerifiedFailurePhase = "pre_execution" | "build" | "runtime" | "output";

/** Explicit output/content verification status (Phase 2a contract). */
export type VerifiedOutputStatus =
  | "content_verified"
  | "output_only_content_unverified"
  | "example_only_content_unverified"
  | "no_output";

/** What stopped a run, and the issue to ask its author to open (see harness/verdict.py BLOCKERS). */
export interface VerifiedBlocker {
  code: string;
  what: string;
  ask_owner: { title: string; body: string };
}

export interface VerifiedVerdict {
  code: VerifiedVerdictCode;
  title: string;
  reason: string;
  basis?: string;
  status_code?: string;
  failure_phase?: VerifiedFailurePhase | null;
  content_verified?: boolean;
  output_status?: VerifiedOutputStatus;
  readme_gaps?: { item: string; text: string }[];
  blockers?: VerifiedBlocker[];
}

export interface VerifiedOutputVerification {
  io_passed: boolean;
  content_verified: boolean;
  status: VerifiedOutputStatus;
  note?: string;
  note_es?: string;
}

export interface VerifiedOutputPreview {
  leg: "external" | "example" | "assisted" | string;
  file: string;
  size_bytes: number;
  binary: boolean;
  truncated: boolean;
  lines: string[];
}

export interface VerifiedAssistedAdjustment {
  rule_id: string;
  category: "environment" | "cli_invocation" | string;
  what_failed_strict: string;
  adjustment_applied: string;
  author_fix: string;
}

export interface VerifiedPanelFallbackAttempt {
  dataset: string;
  panel?: string | null;
  platform?: string | null;
  command?: string;
  exit_code?: number | null;
  adopted: boolean;
  /** Whether the run on this dataset exited 0; absent when it could not be started. */
  runs?: boolean;
  loci_detected?: number;
  io_passed?: boolean;
  content_passed?: boolean;
  log?: string;
  terminal?: string;
  /** Why the run on this dataset could not be started. */
  error?: string;
}

export interface VerifiedAssistedExecutionTrace {
  build?: {
    planned: boolean | string[];
    executed: boolean;
    reused_stage1_image?: boolean;
    exit_code?: number | null;
    passed: boolean;
  };
  run?: {
    planned: boolean | string;
    executed: boolean;
    exit_code?: number | null;
    passed: boolean;
    container_invocations?: number;
    attempts?: VerifiedPanelFallbackAttempt[];
  };
  io_verified?: boolean;
  content_verified?: boolean;
}

export interface VerifiedAssistedSourceIntegrity {
  scope?: "host_checkout_only";
  strhub_source_patches_applied?: boolean;
  tree_sha256_before?: string | null;
  tree_sha256_after?: string | null;
  checkout_unmodified?: boolean | null;
  carrier_origin?: string | null;
}

export interface VerifiedAssistedRun {
  schema?: string;
  attempted: boolean;
  evaluated?: boolean;
  passed: boolean;
  level: VerifiedLevel;
  selection_mode?: "single_run" | "multi_panel_exploration";
  exploration_retained_stage1?: boolean;
  skip_reason_code?: string;
  skip_reason?: string;
  dataset_used?: string;
  execution_basis?: "example" | string;
  platform_override?: string;
  panel_fallback?: {
    from_dataset: string;
    to_dataset: string;
    loci_detected: number;
    /** Loci the run on `from_dataset` recognized; absent when that run exited with an error. */
    from_loci_detected?: number;
  };
  /** Every retry on another registered dataset (slice or platform), adopted or not. */
  panel_fallback_attempts?: VerifiedPanelFallbackAttempt[];
  execution_trace?: VerifiedAssistedExecutionTrace;
  source_integrity?: VerifiedAssistedSourceIntegrity;
  content_verified?: boolean;
  gates: Partial<Record<VerifiedLevel, boolean>>;
  adjustments: VerifiedAssistedAdjustment[];
  verified_commands?: {
    extra_apt?: string[];
    git_https_rewrite?: boolean;
    init_submodules?: boolean;
    install?: string[];
    mkdir_dirs?: string[];
    run?: string;
    dockerfile?: string;
  };
  readme_suggestion?: string;
  io_detail?: { passed?: boolean; outputs?: VerifiedIoOutput[] } | null;
  example_detail?: { applicable?: boolean; passed?: boolean; reason?: string } | null;
  content_detail?: {
    passed?: boolean;
    outputs?: { path?: string; resolved?: string; passed?: boolean; stats?: VerifiedContentStats }[];
  };
  output_preview?: VerifiedOutputPreview | null;
  diagnostics?: Record<string, VerifiedDiagnostic[]>;
  logs?: Record<string, string>;
  terminals?: Record<string, string>;
}

export type VerifiedRecommendation = string | { code: string; text: string };

export type VerifiedWithoutPreparation =
  | string
  | { blocker?: string; basis?: string; reason?: string };

export interface VerifiedPreparedFile {
  path: string;
  replaces?: boolean | string | null;
}

/** The blocks docs/GUIA-PASO-1.md asks a commit to state. */
export type VerifiedStep1Block = "install" | "command" | "input" | "output";

/**
 * Step 1, the documented run, as the engine says it
 * (harness/certificate_text.py::step1_says).
 *
 * `does_not_run` is a finding about the commit and `cannot_tell` one about its
 * documentation; `ours` is a limitation of STRhub's reference data or of its
 * own reader, and the page must never render it as the tool failing. `missing`
 * carries the guide's block keys so the three locales can name them.
 */
export interface VerifiedStep1 {
  code: "runs" | "does_not_run" | "cannot_tell" | "ours" | "none";
  headline: string;
  body: string;
  missing: VerifiedStep1Block[];
  missing_text?: string[];
  guide: string;
}

/**
 * One commit a tool was verified at, as index.json lists it (schema /3).
 *
 * The unit published is the tool AT A COMMIT: every run lands in
 * `<slug>/<sha>/` on gh-pages and the flat entry is an alias of the newest
 * commit. `committed` is when the commit was made — the clock a tool's
 * history runs on — and `generated` is when STRhub verified it; a version
 * verified today can still be the oldest. See the engine's
 * docs/PLAN-Version-History.md.
 */
export interface VerifiedVersionEntry {
  sha: string | null;
  /** Absent on an index from before the engine told instruments apart. */
  instrument?: VerifiedInstrument | null;
  version?: string | null;
  variant?: string | null;
  committed?: string | null;
  generated?: string | null;
  level: VerifiedLevel;
  label?: string;
  verdict?: string | null;
  verdict_basis?: string | null;
  assisted_attempted?: boolean;
  assisted_runs?: boolean;
  assisted_level?: VerifiedLevel | null;
  out_of_scope?: boolean;
  cli_mapping_paused?: boolean;
  content_verified?: boolean;
  errors_reported?: boolean;
  contract_valid?: boolean;
  contract_issues?: string[];
  ci_run?: string | null;
  /** Paths relative to the gh-pages root. */
  report: string;
  page: string;
  pdf?: string;
  /**
   * A tombstone (the engine's publish_layout.retire): the run's files stay
   * and its page still opens, but it is no longer a result — never the
   * card's head, never the note, and not a row of the history. The page
   * says so, and why.
   */
  retired?: { retired: string; reason: string } | null;
}

/** One row in index.json — enough to render a card without fetching the report. */
export interface VerifiedIndexEntry {
  record_type?: "editorial_review";
  evidence_review?: VerifiedEvidenceReview;
  slug: string;
  name: string;
  level: VerifiedLevel;
  label: string;
  contract_valid?: boolean;
  contract_issues?: string[];
  /** The run reported error-severity diagnostics (absent on older reports). */
  errors_reported?: boolean;
  generated: string | null;
  // index/2: what this entry was verified at.
  version?: string | null;
  variant?: string | null;
  sha?: string | null;
  verdict?: string | null;
  verdict_basis?: string | null;
  assisted_attempted?: boolean;
  assisted_runs?: boolean;
  assisted_level?: VerifiedLevel | null;
  out_of_scope?: boolean;
  cli_mapping_paused?: boolean;
  content_verified?: boolean;
  // index/3: the commit's own date, and every commit verified, newest first.
  committed?: string | null;
  versions?: VerifiedVersionEntry[];
  /**
   * The instrument of the alias — what the card's badge rests on. `curated`
   * means the tool has no run of its own instructions yet, and the card must
   * say "not verified as documented" rather than show that result as the
   * tool's own.
   */
  instrument?: VerifiedInstrument | null;
  source_repo: string | null;
  source_ref: string | null;
  ci_run: string | null;
  distinct_str_loci: number | null;
  distinct_snp_markers: number | null;
  total_reads: number | null;
  // Fase 3: matrix + advisory README summary (absent on older reports).
  own_state?: LegState;
  external_state?: LegState;
  readme_score?: number | null;
  readme_max?: number | null;
  // Input dataset types across all legs (e.g. ["illumina-bam-hg38-y"]).
  dataset_types?: string[] | null;
  report: string;
  page: string;
}

export interface VerifiedIndex {
  schema: string;
  generated: string;
  count: number;
  tools: VerifiedIndexEntry[];
}

export interface VerifiedContentStats {
  rows?: number;
  malformed_rows?: number;
  distinct_loci?: number;
  distinct_str_loci?: number;
  distinct_snp_markers?: number;
  /** Every locus named in the output, STR and SNP alike. */
  loci?: string[];
  str_loci?: string[];
  snp_markers?: string[];
  total_reads?: number;
  max_sequence_depth?: number;
  /** Which VCF field (e.g. "FORMAT/DP", "FORMAT/SD") or table column provided the read depth. */
  depth_source?: string;
  /** Deepest first, as `most_common()` left it. */
  top_loci_by_depth?: [string, number][];
  called_genotypes?: number;
  /** How many loci the regions file asked for, and how many the output names. */
  regions_given?: number;
  regions_hit?: number;
}

/**
 * What the Expected IO gate established about one declared output: the file
 * it resolved to, and each check it ran. The gate row says "pass"; this is
 * what passing consisted of, and it is what a reader who wants to see the
 * output rather than take the row's word for it needs first.
 */
export interface VerifiedIoOutput {
  validation_profile?: string;
  validation_status?: "valid" | "invalid" | "unsupported";
  called_records?: number;
  uncalled_rows?: number;
  records_without_gt?: number;
  parse_error?: string;
  files?: VerifiedIoOutput[];
  path?: string;
  format?: string;
  resolved?: string;
  records?: number;
  checks?: Record<string, boolean>;
  passed?: boolean;
}

/** A leg of the verification matrix (own data / external dataset). */
export interface VerifiedMatrixLeg {
  leg: "own" | "external" | string;
  label: string;
  available: boolean;
  io?: boolean;
  content?: boolean;
  passed?: boolean;
  type?: string | null;
  dataset?: string | null;
  fixture_source?: "tool" | "strhub" | null;
}

/** The advisory README "minimum-to-run" check. Never gates the badge. */
export interface VerifiedReadmeCheck {
  gate: "readme";
  advisory: true;
  score: number;
  max: number;
  partialCount?: number;
  empty?: boolean;
  checks: Record<string, { present: boolean; partial?: boolean; matched?: string | null }>;
}

/** How a run became eligible for manual (level 2) verification. */
export type ManualBasis = "declared" | "detected";

/**
 * The engine's verdict on whether this run may be offered manual verification.
 *
 * Level 2 is paid and human-run, so eligibility is never a judgement the web
 * makes: `harness/diagnose_log.py` decides it mechanically from the run's own
 * evidence and stamps a reason code here. The UI only reads it. A report with
 * this field absent predates the check; `eligible: false` means it was checked
 * and did not qualify.
 */
export interface VerifiedManualVerification {
  eligible: boolean;
  basis: ManualBasis | null;
  /** e.g. "declared_incompat:requires_gpu" or "detected_incompat:oom". */
  reason_code: string | null;
  reason: string | null;
}

/** Whether the tool's own maintainer submitted it, or somebody else did. */
export type SubmittedBy = "maintainer" | "third_party";

/**
 * The certificate's own words, written with the report by the engine
 * (certificate_text.certificate_for): what the PDF prints on its cover, in
 * its executive summary, in its closing lists and in its conclusion. The
 * page prints this block rather than rewording it. Absent on reports from
 * before the engine wrote it; the page then falls back to the same policy
 * texts (lib/verified/certificate.ts) and shows no conclusion.
 */
export interface VerifiedCertificate {
  schema: string;
  label: string;
  reached: string;
  summary: {
    purpose: string;
    result: string;
    reached: string;
    why?: string;
    scope: string;
    not_evaluated: string[];
  };
  conclusion: { title: string; body: string }[];
  out_of_scope: string[];
  limitations: string[];
  scope: { statement: string; not: string; disclaimer: string };
}

/** An editorial withdrawal has no new execution gates or CI run. */
export interface VerifiedEvidenceReview {
  id: string;
  reviewed_at: string;
  reason: string;
  archive_url: string;
  review_url: string;
  recovered_evidence_note: string;
}

export interface VerifiedForkProvenance {
  is_fork?: boolean;
  parent?: string;
  parent_url?: string;
  base_branch?: string;
  merge_base?: string;
  ahead_by?: number;
  behind_by?: number;
  files_changed?: number;
  truncated?: boolean;
  counts?: { documentation?: number; data?: number; code?: number };
  changed?: { documentation?: string[]; data?: string[]; code?: string[] };
  kind?: "documentation_only" | "documentation_and_data" | "code" | string;
  compare_url?: string;
}

export interface VerifiedReport {
  record_type?: "execution";
  schema: string;
  tool: {
    name: string;
    version?: string;
    /** Which kit or configuration this attestation is about, when a tool has several. */
    variant?: string;
    maintainer?: string;
    contact?: string;
  };
  /**
   * Who submitted the tool for verification.
   *
   * Distinct from `tool.maintainer`, which names whoever answers for the
   * software: the two are the same person only when a tool's own maintainer
   * submits it. Absent on reports generated before the form asked, and in that
   * case the view must claim nothing — not fall back to the maintainer, which is
   * the assumption this field exists to retire.
   */
  submission?: { by?: SubmittedBy } | null;
  source: {
    repo: string;
    ref?: string;
    ref_resolved?: string;
    /** When the pinned commit was made (committer date). Absent on older reports. */
    committed?: string;
    /** Fork relationship and diff summary against parent repo when evaluated commit comes from a GitHub fork. */
    fork?: VerifiedForkProvenance | null;
  };
  environment: {
    dockerfile?: string;
    os?: string[];
    source?: "documented" | "prepared" | "generated" | "repo" | "submitted" | string;
  };
  /**
   * Manual preparation details when STRhub prepared the environment or inputs
   * (`strhub-prepared-environment/1`).
   */
  preparation?: {
    file: string;
    dataset?: string;
    regions?: string | null;
    installation?: "repository" | "strhub" | string;
    base?: string | null;
    steps?: string[];
    /** Verified command a third party can run after completing `steps`. */
    run_cmd?: string | null;
    files?: VerifiedPreparedFile[];
    why?: string[];
    without_preparation?: VerifiedWithoutPreparation | null;
    /** Optional upstream PR, reproducibility fork/branch, or setup guide URL. */
    pr_url?: string | null;
    fork_url?: string | null;
    guide_url?: string | null;
    /** Short description of what the proposed fix or fork changes. */
    proposed_fix_note?: string | null;
    fork_note?: string | null;
  } | null;
  recommendations?: VerifiedRecommendation[] | null;
  generated: string;
  ci_run?: string;
  gates: Record<VerifiedLevel, boolean> & { example?: boolean };
  level: VerifiedLevel;
  /**
   * Which instrument this run is, and — for a recipe somebody wrote — what it
   * does that the repository's instructions do not. Both absent on reports
   * from before the engine recorded them; `instrumentOfReport` in
   * lib/verified/instrument.ts derives it then, the way the engine does.
   */
  instrument?: VerifiedInstrument | null;
  recipe?: {
    origin?: "proposed" | VerifiedInstrument | null;
    workarounds?: VerifiedWorkaround[];
  } | null;
  /**
   * The verdict: runs, fails, could not be determined, out of scope. A
   * published page leads with it, as the engine's HTML copy does; an
   * `undetermined` one is a finding about the documentation, and the page
   * must not present the rung it happened to reach as the tool's result.
   */
  verdict?: VerifiedVerdict | null;
  /**
   * Step 1, the documented run, which is the headline. The forensic pipeline
   * is a later section and never changes it. Absent on reports written before
   * this field, and then the page falls back to the verdict alone.
   */
  step1?: VerifiedStep1 | null;
  input_contract?: { type?: string | null; regions?: string | null } | null;
  procedure_validation?: { schema: string; valid: boolean; reason: string } | null;
  contract_validation?: { valid: boolean; issues: string[] };
  procedure_review?: {
    install_ready?: boolean;
    may_say_runs?: boolean;
    blocker?: string | null;
    status_code?: string | null;
    installation?: {
      ready?: boolean;
      gap?: string | null;
      reason?: string | null;
    } | null;
    evidence?: {
      proposal?: {
        input_type?: {
          best?: string | null;
          how?: string | null;
          signals?: Record<string, number> | null;
          unsupported?: { kinds?: string[]; platform?: string | null } | null;
        } | null;
      } | null;
    } | null;
  } | null;
  certificate?: VerifiedCertificate | null;
  /**
   * Where the pinned commit sits in its repository now.
   *
   * The attestation stays true about the commit it names — later work does not
   * make it false — but a reviewer holding a manuscript wants to know whether
   * what was verified is what they are looking at. `ref_exists: false` is the
   * one that is a finding rather than context: a force-push or a deleted branch
   * strands an attestation against source nobody can fetch, and being fetchable
   * is the first thing the badge claims. Absent when the check could not be
   * made, and then the view says nothing rather than guessing.
   */
  upstream?: {
    checked?: string;
    repo_exists?: boolean;
    ref_exists?: boolean;
    default_branch?: string;
    status?: string;
    behind_by?: number;
  } | null;
  io_detail?: { passed?: boolean; outputs?: VerifiedIoOutput[] } | null;
  example_detail?: { applicable?: boolean; passed?: boolean; reason?: string } | null;
  /**
   * The command the gates ran, as the tool saw it: the manifest's `run.cmd`
   * with the harness's capture wrapper stripped. The PDF prints it under
   * "Exact Run Command"; the page had nothing, so a reader of a published
   * attestation could not see what was executed without opening the log.
   * Absent on reports written before the engine recorded it.
   */
  run?: { cmd?: string; cwd?: string; effective_cmd?: string; step_outcome?: string } | null;
  /**
   * Why the environment did not build, when it did not.
   *
   * Kept apart from `diagnostics`, which is keyed by verification leg and means
   * "errors the tool reported while running": a build failure happens before any
   * run, and the build log used to be discarded entirely — so a tool that failed
   * to build was published as "Installs — did not pass" with no cause and no
   * side. `faults` says whose: 'author' is correctable and free to re-verify,
   * 'strhub' is ours (we choose the base image of a generated container) and must
   * never read as a finding about the software, 'harness' is a ceiling of the
   * free environment. Empty means the log named nothing we could classify.
   */
  /**
   * Sections where the author documents a known bug or limitation, quoted from
   * their README at the verified commit.
   *
   * The author's own words about their own software: the safest thing a report
   * can carry, and what a reader most needs when a run stops. STRspy documents
   * that its wrapper can exit without doing any work; the report on a run that
   * died in that wrapper said nothing about it, because the section never left
   * the README.
   */
  author_known_issues?: { heading: string; line: number; text: string; truncated?: boolean; url?: string }[];
  /**
   * What the run's configuration rests on, each item openable at the pinned
   * ref: the README line a command was read on, the file that says how to
   * install, the paths that count as example data. A claim a reader cannot
   * open in one click is a claim nobody can challenge.
   */
  evidence?: {
    claim: "install_method" | "published_image" | "bioconda_package" | "fallback_environment"
    | "run_command" | "example_data" | "known_issue" | string;
    /**
     * Where the claim was read: the file tree, the README, a document the
     * README links (`doc`, at the pinned commit) or a wiki page (`wiki`, not
     * versioned with the code, so its URL names no commit).
     */
    kind: "tree" | "readme" | "doc" | "wiki";
    path: string;
    line?: number;
    text?: string;
    url: string;
  }[];
  install_detail?: {
    passed?: boolean;
    diagnostics?: VerifiedDiagnostic[];
    faults?: ("author" | "strhub" | "harness")[];
  } | null;
  content_detail?: {
    passed?: boolean;
    outputs?: { path?: string; resolved?: string; passed?: boolean; stats?: VerifiedContentStats }[];
  };
  output_verification?: VerifiedOutputVerification | null;
  output_preview?: VerifiedOutputPreview | null;
  assisted_run?: VerifiedAssistedRun | null;
  slice_scope_note?: string | null;
  scope_limit?: string | null;
  logs?: Record<string, string>;
  /** Original transcripts with the invocation captured by the runner. */
  terminals?: Record<string, string>;
  diagnostics?: Record<string, VerifiedDiagnostic[]>;
  // Fase 3 additions (optional for backward compatibility with older reports).
  datasets?: VerifiedMatrixLeg[];
  readme_check?: VerifiedReadmeCheck | null;
  /** Level-2 eligibility. Absent on reports generated before the check existed. */
  manual_verification?: VerifiedManualVerification | null;
  /**
   * Notes taken while reading the repository to work out the configuration.
   *
   * Deliberately separate from `gates` and `diagnostics`, which record what
   * running the tool established. Nothing here was run, so the provenance travels
   * with it and the view has to label it as unverified.
   */
  caveats?: {
    source: string;
    model?: string;
    prompt_version?: number;
    items: string[];
  } | null;
  /**
   * What the run needed that the repository does not provide.
   *
   * A ladder reads as a property of the software and silently absorbs whatever it
   * took to get there — a configuration file built by hand, an environment
   * written for the run. Stating the requirements keeps the badge meaning what it
   * measured, and answers the question an adopter actually has.
   */
  needed_beyond_repo?: string[] | null;
  repo_test_data?: {
    known?: boolean;
    present?: boolean;
    count?: number;
    paths?: string[];
  } | null;
  /** Optional localized editorial prose for manual reports (ES/PT; top-level fields remain canonical EN). */
  i18n?: Partial<Record<"es" | "en" | "pt", VerifiedManualI18n>> | null;
  scope: string;
}

export interface VerifiedManualI18n {
  plain_why?: string;
  without_preparation?: VerifiedWithoutPreparation;
  reason?: string;
  base?: string;
  proposed_fix_note?: string;
  recommendations?: VerifiedRecommendation[];
  files?: VerifiedPreparedFile[];
}

/** Editorial notices cannot be passed to execution-only renderers or offers. */
export interface VerifiedEditorialNotice extends Pick<VerifiedReport, "schema" | "tool" | "source" | "generated" | "scope"> {
  record_type: "editorial_review";
  evidence_review: VerifiedEvidenceReview;
  ci_run: null;
}

export type VerifiedPublication = VerifiedReport | VerifiedEditorialNotice;

export interface VerifiedDiagnostic {
  id: string;
  severity: "error" | "warning" | "info";
  title: string;
  suggestion?: string;
  /** How many log lines matched this rule (the scale of the failure). */
  count?: number;
  /** Distinct captured values, e.g. the per-locus files that failed to open. */
  examples?: string[];
}

/** Per-level presentation: human label + a Tailwind-friendly tone. */
export const VERIFIED_LEVELS: Record<
  VerifiedLevel,
  { label: string; tone: "green" | "amber" | "red" }
> = {
  content: { label: "Runs + Plausible output", tone: "green" },
  io: { label: "Runs + Expected IO", tone: "green" },
  runs: { label: "Runs", tone: "green" },
  installs: { label: "Installs", tone: "amber" },
  available: { label: "Available", tone: "amber" },
  none: { label: "Not run", tone: "red" },
};

/**
 * A gate is one check; a level is how far the run got. They are different things
 * and now read as different things.
 *
 * The gate rows used to borrow the LEVEL labels, so the last check appeared as
 * "Runs + Plausible output" on the site while the PDF called the same check
 * "Output Structure Validation". A reviewer can have both open at once, and two
 * names for one thing is two things. Short names here; the cumulative label stays
 * on the badge, where the accumulation is the point. Keep in step with
 * GATE_DISPLAY in harness/generate_pdf.py.
 */
export const VERIFIED_GATES: {
  key: VerifiedLevel;
  label: string;
  labelKey: string;
  meaningKey: string;
}[] = [
    { key: "available", label: "Available", labelKey: "verified.gate.name.available", meaningKey: "verified.gate.available" },
    { key: "installs", label: "Installs", labelKey: "verified.gate.name.installs", meaningKey: "verified.gate.installs" },
    { key: "runs", label: "Runs", labelKey: "verified.gate.name.runs", meaningKey: "verified.gate.runs" },
    { key: "io", label: "Expected IO", labelKey: "verified.gate.name.io", meaningKey: "verified.gate.io" },
    { key: "content", label: "Plausible Output", labelKey: "verified.gate.name.content", meaningKey: "verified.gate.content" },
  ];
