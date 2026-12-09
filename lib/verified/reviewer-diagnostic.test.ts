import { describe, expect, it } from "vitest";
import { buildReviewerDiagnostic, findDownloadFailure, findUnopenedFile } from "./reviewer-diagnostic";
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

// Same log lines as the `build_download_failed` rules of harness/diagnose_log.py.
describe("findDownloadFailure", () => {
  const failedInstall: VerifiedAssistedRun = {
    attempted: true,
    passed: false,
    level: "available",
    adjustments: [],
    gates: { available: true, installs: false, runs: false, io: false, content: false },
    verified_commands: { install: ["docker build ."] },
  };

  it("reads curl's exit code line and names the address curl was given", () => {
    const log = [
      "#8 [4/6] RUN curl -fsSL https://example.org/releases/tool-1.2.tar.gz -o /tmp/tool.tgz",
      "#8 0.412 curl: (22) The requested URL returned error: 404",
    ].join("\n");
    expect(findDownloadFailure(log)).toEqual({
      target: "https://example.org/releases/tool-1.2.tar.gz",
      vcsClone: false,
    });
    const res = buildReviewerDiagnostic(failedInstall, log, "", "en");
    expect(res?.findings.map((f) => f.id)).toEqual(["broken_build_archive_url"]);
    expect(res?.findings[0].where).toContain("https://example.org/releases/tool-1.2.tar.gz");
  });

  it("reads wget's HTTP error and takes the address from wget's own fetch line", () => {
    const log = [
      "--2024-05-01 10:00:00--  https://drive5.com/downloads/usearch.gz",
      "Resolving drive5.com... 1.2.3.4",
      "HTTP request sent, awaiting response... 404 Not Found",
      "2024-05-01 10:00:01 ERROR 404: Not Found.",
    ].join("\n");
    expect(findDownloadFailure(log)?.target).toBe("https://drive5.com/downloads/usearch.gz");
    expect(findDownloadFailure("wget: unable to resolve host address 'example.invalid'")).not.toBeNull();
  });

  it("reads BuildKit's failed RUN line for a wget step", () => {
    const log =
      'ERROR: failed to solve: process "/bin/sh -c wget -q https://example.org/x.zip && unzip x.zip" did not complete successfully: exit code: 8';
    expect(findDownloadFailure(log)?.target).toBe("https://example.org/x.zip");
  });

  it("reads pip's failed clone of a VCS requirement and says so", () => {
    const log = [
      "  Running command git clone --filter=blob:none --quiet https://github.com/example/gone.git /tmp/pip-req-build-abc",
      "  fatal: could not read Username for 'https://github.com': terminal prompts disabled",
      "  error: subprocess-exited-with-error",
      "  × git clone --filter=blob:none --quiet https://github.com/example/gone.git /tmp/pip-req-build-abc did not run successfully.",
    ].join("\n");
    expect(findDownloadFailure(log)).toEqual({ target: "https://github.com/example/gone.git", vcsClone: true });
    const res = buildReviewerDiagnostic(failedInstall, log, "", "es");
    expect(res?.findings[0].where).toContain("no pudo clonar un requisito de control de versiones");
    expect(res?.findings[0].where).toContain("https://github.com/example/gone.git");
  });

  it("reads xz, zstd and unzip rejecting a file that is not in their format", () => {
    const fetched = "Downloading tool-2.0 from https://example.org/tool-2.0.tar.xz";
    expect(findDownloadFailure(`${fetched}\nxz: (stdin): File format not recognized`)?.target).toBe(
      "https://example.org/tool-2.0.tar.xz",
    );
    expect(findDownloadFailure("zstd: /tmp/a.zst: unknown header")).not.toBeNull();
    expect(
      findDownloadFailure("  End-of-central-directory signature not found.  Either this file is not a zipfile"),
    ).not.toBeNull();
    expect(findDownloadFailure("gzip: stdin: not in gzip format")).not.toBeNull();
  });

  it("does not read a download address alone as a failure", () => {
    expect(findDownloadFailure("-- Using src='https://example.org/htslib-1.9.tar.bz2'\nmake: *** [all] Error 2")).toBeNull();
    expect(findDownloadFailure("curl --version\ncurl 8.5.0 (x86_64-pc-linux-gnu)")).toBeNull();
  });
});

// Invented programs and files: the signal is read from how the line is
// worded, as harness/diagnose_log.py's `cannot_open` rules read it.
describe("a file the program could not open", () => {
  const ranThenStopped: VerifiedAssistedRun = {
    attempted: true,
    passed: false,
    level: "installs",
    adjustments: [],
    gates: { available: true, installs: true, runs: false, io: false, content: false },
    verified_commands: { run: "paneltally -k markerSheet /data/in/sample.fastq > alleles.txt" },
  };

  it.each([
    ["Failed to open markerSheet for reading", "markerSheet"],
    ["ERROR: can't open regions.txt: No such file or directory", "regions.txt"],
    ['[E::open_input] Failed to open file "genome.fa" : No such file or directory', "genome.fa"],
    ["fatal: could not open data/panel.json for writing", "data/panel.json"],
    ["Unable to open input file settingsFile for reading", "settingsFile"],
  ])("names the file in %j", (line, name) => {
    expect(findUnopenedFile(`starting\n${line}\nexiting`)).toBe(name);
  });

  it.each([
    "error while loading shared libraries: libfoo.so.2: cannot open shared object file: No such file or directory",
    "Error: cannot open display: :0",
    "opening the file now for reading",
  ])("is not read into %j", (line) => {
    expect(findUnopenedFile(line)).toBeNull();
  });

  it.each([
    ["en", "could not open `markerSheet`"],
    ["es", "no pudo abrir `markerSheet`"],
    ["pt", "não conseguiu abrir `markerSheet`"],
  ])("is the %s finding for a run that stopped on it", (lang, said) => {
    const res = buildReviewerDiagnostic(ranThenStopped, "", "Failed to open markerSheet for reading\n", lang);
    expect(res?.installPassed).toBe(true);
    expect(res?.findings.map((f) => f.id)).toEqual(["cannot_open_file"]);
    expect(res?.findings[0].where).toContain(said);
    expect(res?.findings[0].tryNext).toContain("`markerSheet`");
  });

  it("identifies POSIX exit 127 when a slash-prefixed executable path does not exist", () => {
    const res = buildReviewerDiagnostic(
      ranThenStopped,
      "",
      "/bin/bash: line 1: ../bin/repeatcaller: No such file or directory\n[exit 127]\n",
      "en",
    );
    expect(res?.installPassed).toBe(true);
    expect(res?.findings.map((f) => f.id)).toEqual(["missing_invoked_executable"]);
    expect(res?.findings[0].where).toContain("`../bin/repeatcaller`");
    expect(res?.findings[0].tryNext).toContain("`repeatcaller`");
  });

  it("identifies missing autotools auxiliary scripts before ./configure", () => {
    const buildStopped: VerifiedAssistedRun = {
      attempted: true,
      passed: false,
      level: "available",
      gates: { available: true, installs: false, runs: false, io: false, content: false },
      adjustments: [],
    };
    const res = buildReviewerDiagnostic(
      buildStopped,
      "configure: error: cannot find required auxiliary files: config.guess config.sub\n[exit 1]\n",
      "",
      "es",
    );
    expect(res?.installPassed).toBe(false);
    expect(res?.findings.map((f) => f.id)).toEqual(["autotools_aux_missing"]);
    expect(res?.findings[0].tryNext).toContain("autoreconf -i");
  });
});
