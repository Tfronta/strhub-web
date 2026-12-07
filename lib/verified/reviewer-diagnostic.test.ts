import { describe, expect, it } from "vitest";
import { buildReviewerDiagnostic } from "./reviewer-diagnostic";
import type { VerifiedAssistedRun } from "@/types/verified";

describe("buildReviewerDiagnostic", () => {
  it("extracts legacy Conda version pin conflicts when installation stops", () => {
    const assisted: VerifiedAssistedRun = {
      attempted: true,
      passed: false,
      level: "available",
      adjustments: [],
      gates: { available: true, installs: false, runs: false, io: false, content: false },
      verified_commands: {
        install: ["conda env create --name strhub_assisted --file=environment.yml"],
      },
    };
    const buildLog = `
└─ samtools ==1.7 1 is installable and it requires
   └─ openssl >=1.1.0,<=1.1.1 * with the potential options
      ├─ openssl [1.1.1a] conflicts with any installable versions previously reported;
`;
    const res = buildReviewerDiagnostic(assisted, buildLog, "", "es");
    expect(res?.installPassed).toBe(false);
    expect(res?.findings.map((f) => f.id)).toEqual(["conda_pin_conflict"]);
    expect(res?.findings[0].where).toContain("environment.yml");
    expect(res?.findings[0].where).toContain("samtools");
  });

  it("extracts unconfigured placeholder paths and missing helper binaries when installation passes", () => {
    const assisted: VerifiedAssistedRun = {
      attempted: true,
      passed: false,
      level: "installs",
      adjustments: [],
      gates: { available: true, installs: true, runs: false, io: false, content: false },
      verified_commands: {
        install: ["bash install.sh"],
        run: "tools/bin/bpipe run pipelines/STRetch_wgs_bam_pipeline.groovy /data/in/input.bam",
      },
    };
    const buildLog =
      "WARNING: mosdepth could not be found!!!! You will need to download and install mosdepth manually, then add its path to /opt/tool/pipelines/pipeline_config.groovy";
    const runLog =
      "java -Dsamjdk.reference_fasta=path/to/reference_genome_used_to_create_cram.fasta -jar bazam.jar";
    const res = buildReviewerDiagnostic(assisted, buildLog, runLog, "en");
    expect(res?.installPassed).toBe(true);
    expect(res?.findings.map((f) => f.id)).toEqual([
      "unconfigured_placeholder_in_config",
      "missing_helper_binary",
    ]);
    expect(res?.findings[0].where).toContain("pipelines/pipeline_config.groovy");
    expect(res?.findings[1].where).toContain("mosdepth");
  });

  it("surfaces wrapper/config guidance when a custom config launcher stops after clean install", () => {
    const assisted: VerifiedAssistedRun = {
      attempted: true,
      passed: false,
      level: "installs",
      gates: { available: true, installs: true, runs: false, io: false, content: false },
      adjustments: [
        {
          rule_id: "custom_config_diagnostic_run",
          category: "cli_invocation",
          what_failed_strict: "custom",
          adjustment_applied: "ran as written",
          author_fix: "add cli flags",
        },
      ],
      verified_commands: {
        install: ["conda env create --name strhub_assisted --file=setup/STRspy_2.0_env.yml"],
        run: "bash ./STRspy_run_v2.0_Args.sh config/InputConfig.txt config/ToolsConfig.txt",
      },
    };
    const res = buildReviewerDiagnostic(
      assisted,
      "Executing transaction: ... done",
      "please make sure you are in the same directory of STRspy\n[exit 1]",
      "es",
    );
    expect(res?.installPassed).toBe(true);
    expect(res?.findings.map((f) => f.id)).toEqual(["wrapper_or_config_validation"]);
    expect(res?.findings[0].where).toContain("./STRspy_run_v2.0_Args.sh");
    expect(res?.findings[0].where).toContain("config/InputConfig.txt");
  });

  it("never invents findings when console logs carry no identifiable pattern", () => {
    const assisted: VerifiedAssistedRun = {
      attempted: true,
      passed: false,
      level: "installs",
      adjustments: [],
      gates: { available: true, installs: true, runs: false, io: false, content: false },
      verified_commands: {
        install: ["make"],
        run: "./run_tool /data/in/input.bam",
      },
    };
    const res = buildReviewerDiagnostic(assisted, "make: done", "Segmentation fault\n[exit 139]", "en");
    expect(res?.installPassed).toBe(true);
    expect(res?.findings).toEqual([]);
  });

  it("detects broken external archive downloads or tarball extraction failures during build", () => {
    const assisted: VerifiedAssistedRun = {
      attempted: true,
      passed: false,
      level: "available",
      adjustments: [],
      gates: { available: true, installs: false, runs: false, io: false, content: false },
      verified_commands: {
        install: ["cmake -B build && cmake --build build"],
      },
    };
    const buildLog = `
CMake Error at htslib-stamp/extract-htslib.cmake:40 (message):
  error: extract of '/opt/tool/build/htslib-1.9.tar.bz2' failed
bzip2: (stdin) is not a bzip2 file.
`;
    const res = buildReviewerDiagnostic(assisted, buildLog, "", "es");
    expect(res?.installPassed).toBe(false);
    expect(res?.findings.map((f) => f.id)).toEqual(["broken_build_archive_url"]);
    expect(res?.findings[0].where).toContain("htslib-1.9.tar.bz2");
  });
});
