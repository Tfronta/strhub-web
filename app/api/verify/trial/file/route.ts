/**
 * Serve the original files of a trial straight from its run artifact.
 * In local development (`NODE_ENV === "development"`), requesting `name=pdf`
 * re-renders the Executive PDF with local `generate_pdf.py` when present so
 * layout/copy changes (and companion Level 3 manual results) can be previewed
 * immediately without waiting for a new CI workflow run.
 */
import { type NextRequest, NextResponse } from "next/server";
import { getVerifiedIndex, getVerifiedReportAt } from "@/lib/verified";
import { findExistingCommitMatch } from "@/lib/verified/existing-match";
import { repoSlugOf } from "@/lib/verified/repo-url";
import { getTrial, getTrialFile, TRIAL_ID_RE, type TrialStatus } from "@/lib/verified/trial";
import { isTrialFileName } from "@/lib/verified/log-files";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function renderDevExecutivePdf(
  id: string,
  trial: TrialStatus,
): Promise<Uint8Array | null> {
  if (process.env.NODE_ENV !== "development" || !trial.report || !trial.recipe?.manifest_yml) {
    return null;
  }
  try {
    const fs = await import("fs/promises");
    const os = await import("os");
    const path = await import("path");
    const { execFile } = await import("child_process");
    const { promisify } = await import("util");
    const execFileAsync = promisify(execFile);

    const engineRoot = path.resolve(process.cwd(), "../strhub-verified-next");
    const script = path.join(engineRoot, "harness/generate_pdf.py");
    const datasets = path.join(engineRoot, "datasets/index.json");
    const venvPy = path.join(engineRoot, ".venv/bin/python");
    let pyBin = "python3";
    try {
      await fs.access(venvPy);
      pyBin = venvPy;
    } catch {
      // use system python3
    }
    await fs.access(script);

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "strhub-exec-pdf-"));
    try {
      const slug = trial.recipe.slug || trial.slug || id;
      const reportsDir = path.join(tmpDir, "reports");
      await fs.mkdir(reportsDir, { recursive: true });
      const manifestPath = path.join(tmpDir, "manifest.yml");
      await fs.writeFile(manifestPath, trial.recipe.manifest_yml, "utf-8");
      await fs.writeFile(
        path.join(reportsDir, `${slug}.json`),
        JSON.stringify(trial.report),
        "utf-8",
      );

      // Copy cached terminal/log transcripts so interpret_result_items_for inspects real exit/Conda lines
      for (const leg of ["build", "external", "assisted-build", "assisted-external"] as const) {
        const termBytes = getTrialFile(id, `terminal-${leg}`);
        const termName =
          trial.report.terminals?.[leg] ||
          trial.report.assisted_run?.terminals?.[leg];
        if (termBytes && termName) {
          await fs.writeFile(path.join(reportsDir, path.basename(termName)), termBytes);
        }
        const logBytes = getTrialFile(id, `log-${leg}`);
        const logName =
          trial.report.logs?.[leg] ||
          trial.report.assisted_run?.logs?.[leg];
        if (logBytes && logName) {
          await fs.writeFile(path.join(reportsDir, path.basename(logName)), logBytes);
        }
      }

      let manualPath = "";
      if (trial.report.source?.repo) {
        const rSlug = repoSlugOf(trial.report.source.repo);
        const sha = trial.report.source.ref_resolved ?? trial.report.source.ref ?? "";
        if (rSlug && sha) {
          const idx = await getVerifiedIndex({ fresh: false }).catch(() => null);
          const match = idx ? findExistingCommitMatch(idx, rSlug, sha) : null;
          if (match?.manual?.reportPath) {
            const mRep = await getVerifiedReportAt(match.manual.reportPath).catch(() => null);
            if (mRep && mRep.record_type !== "editorial_review") {
              manualPath = path.join(tmpDir, "manual.json");
              await fs.writeFile(manualPath, JSON.stringify(mRep), "utf-8");
            }
          }
        }
      }

      const outPdf = path.join(tmpDir, "executive.pdf");
      const args = [
        script,
        "--manifest",
        manifestPath,
        "--datasets",
        datasets,
        "--publishable",
        "false",
        "--dispatch-id",
        id,
        "--out",
        outPdf,
      ];
      if (manualPath) {
        args.push("--manual-report", manualPath);
      }
      await execFileAsync(pyBin, args, { cwd: tmpDir, timeout: 20_000 });
      return new Uint8Array(await fs.readFile(outPdf));
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const name = request.nextUrl.searchParams.get("name") ?? "";
  if (!TRIAL_ID_RE.test(id) || !isTrialFileName(name)) {
    return NextResponse.json({ ok: false, error: "bad request" }, { status: 400 });
  }
  const trial = await getTrial(id);
  let bytes: Uint8Array | null = null;
  if (name === "pdf") {
    bytes = await renderDevExecutivePdf(id, trial);
  }
  if (!bytes) {
    bytes = getTrialFile(id, name);
  }
  if (!bytes) return NextResponse.json({ ok: false, error: "not available" }, { status: 404 });
  const slug = (trial.slug ?? id).replace(/[^A-Za-z0-9._-]/g, "-");
  const type = name === "pdf" ? "application/pdf" : name === "html" ? "text/html" : "text/plain";
  const filename = name === "pdf" || name === "html" ? `${slug}.${name}` : `${slug}.${name}.txt`;
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": name === "pdf" ? type : `${type}; charset=utf-8`,
      "Content-Disposition": `${name === "pdf" ? "attachment" : "inline"}; filename="${filename}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": process.env.NODE_ENV === "development" && name === "pdf" ? "no-store" : "private, max-age=3600",
    },
  });
}
