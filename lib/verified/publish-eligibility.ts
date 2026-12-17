/**
 * Pure domain anti-spam and card-ownership eligibility check for opt-in
 * promotion of a completed 30-day trial to the permanent STRhub Verified
 * public catalogue (`gh-pages`).
 *
 * Mirrors `harness/publish_gate.py` (`decide(..., require_domain=True)`):
 *   - Never filters on 5/5 success (passes, errors, missing steps, and scope
 *     boundaries are all publishable scientific findings).
 *   - Rejects unrelated non-bioinformatics repositories automatically without
 *     manual moderation.
 *   - Protects existing catalogue cards from cross-owner fork collisions.
 */
import type { VerifiedIndex, VerifiedReport } from "@/types/verified";
import { findExistingCommitMatch } from "./existing-match";
import { repoSlugOf } from "./repo-url";
import { normalizeRepo } from "./store";
import type { TrialRecipe } from "./trial";

const PUBLISHED_VERDICTS = new Set(["runs", "fails", "undetermined"]);
const INFRA_BASES = new Set(["strhub_infra", "strhub"]);

const TYPE_SLUG_SUFFIX: Record<string, string> = {
  "illumina-bam-hg38": "",
  "illumina-str-fastq": "",
  "illumina-bam-hg38-y": "y",
  "ont-bam-hg38": "ont",
  "ont-bam-hg38-med": "ont-med",
  "ont-fastq": "ont",
  "pacbio-hifi-bam-hg38": "hifi",
  "illumina-bam-hg38-med": "med",
  "pacbio-hifi-bam-hg38-med": "hifi-med",
  "illumina-snp-fastq": "snp",
  "capillary-fsa": "fsa",
};

const CORE_STR_PATTERNS: readonly [string, RegExp][] = [
  ["tandem_repeat", /\b(?:short\s+)?tandem[- ]repeats?\b/i],
  ["microsatellite", /\bmicrosatellites?\b|\bminisatellites?\b/i],
  ["str_vntr", /\bstrs?\b|\bvntrs?\b/i],
  ["codis", /\bcodis\b/i],
  ["stutter", /\bstutter\b/i],
  ["forensic", /\bforensics?\b/i],
  ["capillary_ce", /\belectrophoresis\b|\.(?:fsa|hid)\b/i],
  ["repeat_expansion", /\brepeat[- ](?:expansions?|motifs?|units?|loci|tracts?)\b|\btrinucleotides?\b/i],
];

const GENOMICS_PATTERNS: readonly [string, RegExp][] = [
  ["bam_cram", /\b(?:bam|cram|sam)\b/i],
  ["fastq_fasta", /\b(?:fastq|fasta)\b|\.(?:fq|fa)(?:\.gz)?\b/i],
  ["vcf_bcf", /\b(?:vcf|bcf|gvcf)\b/i],
  ["bed_maf", /\.(?:bed|maf)\b|\bbed\s+files?\b/i],
  ["raw_signal", /\b(?:fast5|pod5)\b/i],
  ["allele", /\balleles?\b|\ballelic\b/i],
  ["genotype", /\bgenotyp(?:e|es|ed|ing)\b|\bhaplotyp(?:e|es|ing)\b/i],
  ["locus", /\b(?:locus|loci)\b/i],
  ["genome", /\b(?:chromosomes?|genom(?:e|es|ic)|grch3[78]|hg(?:19|38))\b/i],
  ["sequencing", /\b(?:sequencing|illumina|nanopore|pacbio|amplicons?|paired[- ]end|short[- ]reads?|long[- ]reads?)\b/i],
  ["bio_toolchain", /\b(?:htslib|samtools|bcftools|pysam|biopython|bioconda|bioconductor|bwa|minimap2)\b/i],
];

export function deriveCatalogueSlug(
  report: VerifiedReport,
  recipe?: TrialRecipe | null,
): string {
  const recipeSlug = (recipe?.slug ?? "").trim().toLowerCase();
  if (
    recipeSlug &&
    !recipeSlug.startsWith("trial-") &&
    /^[a-z0-9][a-z0-9._-]*$/.test(recipeSlug)
  ) {
    return recipeSlug;
  }
  const base = (report.tool?.name ?? "tool")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const inputType =
    report.input_contract?.type ??
    report.datasets?.find((d) => d.type)?.type ??
    "";
  let suffix = "";
  if (inputType) {
    const mapped = TYPE_SLUG_SUFFIX[inputType];
    suffix = mapped !== undefined ? mapped : (inputType.split("-").pop() ?? "");
  }
  return (suffix ? `${base}-${suffix}` : base) || "tool";
}

export function hasBioinformaticsDomainSignal(
  report: VerifiedReport,
  recipe?: TrialRecipe | null,
): boolean {
  const chunks: string[] = [];
  if (report.tool?.name) chunks.push(report.tool.name);
  if (report.input_contract?.type) chunks.push(report.input_contract.type);
  for (const ds of report.datasets ?? []) {
    if (ds?.type) chunks.push(ds.type);
  }
  for (const ev of report.evidence ?? []) {
    if (ev?.text) chunks.push(ev.text);
    if (ev?.path) chunks.push(ev.path);
  }
  const proposal = (recipe?.proposal ?? null) as Record<string, unknown> | null;
  if (proposal && typeof proposal === "object") {
    if (typeof proposal.readme_text === "string") {
      chunks.push(proposal.readme_text);
    }
    if (Array.isArray(proposal.source_documents)) {
      for (const doc of proposal.source_documents) {
        if (doc && typeof doc === "object" && typeof (doc as Record<string, unknown>).text === "string") {
          chunks.push(String((doc as Record<string, unknown>).text));
        }
      }
    }
    if (Array.isArray(proposal.tree_paths)) {
      for (const p of proposal.tree_paths.slice(0, 500)) {
        if (typeof p === "string") chunks.push(p);
      }
    }
    const it = proposal.input_type as Record<string, unknown> | undefined;
    if (it && typeof it === "object") {
      if (typeof it.best === "string") chunks.push(it.best);
      if (typeof it.unsupported === "string") chunks.push(it.unsupported);
    }
  }

  const haystack = chunks.join("\n");
  const hasCore = CORE_STR_PATTERNS.some(([, rx]) => rx.test(haystack));
  if (hasCore) return true;
  let genomicsCount = 0;
  for (const [, rx] of GENOMICS_PATTERNS) {
    if (rx.test(haystack)) {
      genomicsCount++;
      if (genomicsCount >= 2) return true;
    }
  }
  return false;
}

export type PublishEligibilityReason =
  | "eligible"
  | "already_published"
  | "invalid_contract"
  | "infra_or_invalid_verdict"
  | "card_owned_by_other_repo"
  | "domain_not_eligible";

export interface PublishEligibilityResult {
  eligible: boolean;
  alreadyPublished: boolean;
  reason: PublishEligibilityReason;
  slug: string;
  url: string;
}

export function checkPublishEligibility({
  report,
  recipe,
  index,
}: {
  report: VerifiedReport;
  recipe?: TrialRecipe | null;
  index?: VerifiedIndex | null;
}): PublishEligibilityResult {
  const slug = deriveCatalogueSlug(report, recipe);
  const defaultUrl = `/verified/${slug}`;

  if (report.contract_validation?.valid === false) {
    return {
      eligible: false,
      alreadyPublished: false,
      reason: "invalid_contract",
      slug,
      url: defaultUrl,
    };
  }

  const code = report.verdict?.code ?? "";
  const basis = report.verdict?.basis ?? "";
  if (!PUBLISHED_VERDICTS.has(code) || INFRA_BASES.has(basis)) {
    return {
      eligible: false,
      alreadyPublished: false,
      reason: "infra_or_invalid_verdict",
      slug,
      url: defaultUrl,
    };
  }

  const repoUrl = report.source?.repo ?? "";
  const repoSlug = repoSlugOf(repoUrl);
  const sha = report.source?.ref_resolved ?? report.source?.ref ?? "";

  if (index && repoSlug && sha) {
    const match = findExistingCommitMatch(index, repoSlug, sha);
    if (match?.auto) {
      return {
        eligible: false,
        alreadyPublished: true,
        reason: "already_published",
        slug: match.slug,
        url: match.auto.href || match.href,
      };
    }
  }

  if (index && repoUrl) {
    const ownerEntry = index.tools.find((t) => t.slug === slug);
    if (
      ownerEntry?.source_repo &&
      normalizeRepo(ownerEntry.source_repo) !== normalizeRepo(repoUrl)
    ) {
      return {
        eligible: false,
        alreadyPublished: false,
        reason: "card_owned_by_other_repo",
        slug,
        url: defaultUrl,
      };
    }
  }

  if (!hasBioinformaticsDomainSignal(report, recipe)) {
    return {
      eligible: false,
      alreadyPublished: false,
      reason: "domain_not_eligible",
      slug,
      url: defaultUrl,
    };
  }

  return {
    eligible: true,
    alreadyPublished: false,
    reason: "eligible",
    slug,
    url: defaultUrl,
  };
}
