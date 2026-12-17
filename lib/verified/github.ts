/**
 * GitHub App client for the STRhub Verified engine.
 *
 * The app dispatches private trials, reads their artifacts and manages records
 * from the retired submission queue.
 *
 * Configuration (server-side env only — never exposed to the client):
 *   GITHUB_APP_ID                 numeric App id
 *   GITHUB_APP_PRIVATE_KEY        PEM private key (raw, or base64-encoded)
 *   GITHUB_APP_INSTALLATION_ID    installation id on the engine repo
 *   VERIFIED_ENGINE_REPO          "owner/name" (default "Tfronta/strhub-verified-next")
 *   VERIFIED_ENGINE_BRANCH        default branch for commits (default "main")
 *   VERIFIED_WORKFLOW_FILE        workflow filename (default "verify.yml")
 */
import jwt from "jsonwebtoken";

const API = "https://api.github.com";

export const ENGINE_REPO =
  process.env.VERIFIED_ENGINE_REPO || "Tfronta/strhub-verified-next";
export const ENGINE_BRANCH = process.env.VERIFIED_ENGINE_BRANCH || "main";
export const WORKFLOW_FILE =
  process.env.VERIFIED_WORKFLOW_FILE || "verify.yml";
export const PROMOTE_WORKFLOW_FILE =
  process.env.VERIFIED_PROMOTE_WORKFLOW_FILE || "promote_trial.yml";

export class GitHubConfigError extends Error {}

/** The live engine. Writing here publishes to the real catalogue. */
const PRODUCTION_ENGINE = "Tfronta/strhub-verified-next";

/**
 * Refuse to mutate the live engine from a non-production process.
 *
 * A dev server picks up `.env.local`, which holds the real GitHub App
 * credentials, so a request to a local route reaches the production engine with
 * full write access. That is not theoretical: a smoke test of the submit
 * endpoint committed a tool directory, was approved, ran, and published an
 * attestation for software that did not exist — visible in the public catalogue
 * until it was removed by hand.
 *
 * Reads are untouched; only writes are gated, and only when the target is the
 * live engine. Point `VERIFIED_ENGINE_REPO` at a scratch repo to develop against
 * it, or set `ALLOW_PROD_ENGINE_WRITES=1` to say the risk is understood.
 */
function assertWritable(action: string): void {
  if (process.env.NODE_ENV === "production") return;
  if (ENGINE_REPO !== PRODUCTION_ENGINE) return;
  if (process.env.ALLOW_PROD_ENGINE_WRITES === "1") return;
  throw new GitHubConfigError(
    `Refusing to ${action} on the production engine (${ENGINE_REPO}) from a ` +
      `non-production process. Set VERIFIED_ENGINE_REPO to a scratch repo, or ` +
      `ALLOW_PROD_ENGINE_WRITES=1 if this is intentional.`
  );
}
export class GitHubApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function privateKey(): string {
  const raw = process.env.GITHUB_APP_PRIVATE_KEY;
  if (!raw) throw new GitHubConfigError("GITHUB_APP_PRIVATE_KEY is not set");
  // Accept either a raw PEM or a base64-encoded PEM (handy for env vars).
  if (raw.includes("BEGIN")) return raw.replace(/\\n/g, "\n");
  try {
    return Buffer.from(raw, "base64").toString("utf-8");
  } catch {
    return raw;
  }
}

/** Short-lived (10 min) App JWT, signed with the App private key (RS256). */
function appJwt(): string {
  const appId = process.env.GITHUB_APP_ID;
  if (!appId) throw new GitHubConfigError("GITHUB_APP_ID is not set");
  const now = Math.floor(Date.now() / 1000);
  return jwt.sign(
    { iat: now - 30, exp: now + 9 * 60, iss: appId },
    privateKey(),
    { algorithm: "RS256" }
  );
}

let cachedToken: { token: string; expiresAt: number } | null = null;

/** Exchange the App JWT for an installation access token (cached ~50 min). */
export async function getInstallationToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt - Date.now() > 5 * 60 * 1000) {
    return cachedToken.token;
  }
  const installationId = process.env.GITHUB_APP_INSTALLATION_ID;
  if (!installationId)
    throw new GitHubConfigError("GITHUB_APP_INSTALLATION_ID is not set");

  const res = await fetch(
    `${API}/app/installations/${installationId}/access_tokens`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${appJwt()}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }
  );
  if (!res.ok) {
    throw new GitHubApiError(
      `Failed to mint installation token: ${res.status} ${await res.text()}`,
      res.status
    );
  }
  const data = (await res.json()) as { token: string; expires_at: string };
  cachedToken = {
    token: data.token,
    expiresAt: new Date(data.expires_at).getTime(),
  };
  return data.token;
}

async function gh<T>(
  path: string,
  init: RequestInit & { token?: string } = {}
): Promise<T> {
  const token = init.token ?? (await getInstallationToken());
  const res = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new GitHubApiError(
      `${init.method ?? "GET"} ${path} → ${res.status}: ${await res.text()}`,
      res.status
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Read a PUBLIC repository that is not the engine — the author's own repo.
 *
 * Prefilling the form from the repo the author just pasted means a request per
 * keystroke-settled URL, and unauthenticated GitHub allows 60 an hour PER
 * CLIENT IP: on a deploy behind a proxy that is 60 an hour for everyone
 * together. The installation token raises that to 5,000, so it is used when the
 * App is configured, and the call falls back to unauthenticated when it is not
 * (local development) or when the installation cannot see the resource.
 *
 * Returns null for 404 so a missing release or a typo'd URL is a value, not an
 * exception — every caller here treats "not there" as ordinary.
 */
export async function ghPublic<T>(path: string): Promise<T | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  let token: string | null = null;
  try {
    token = await getInstallationToken();
  } catch {
    token = null; // App not configured — public reads still work unauthenticated.
  }

  const attempt = async (auth: string | null): Promise<Response> =>
    fetch(`${API}${path}`, {
      headers: auth ? { ...headers, Authorization: `Bearer ${auth}` } : headers,
      cache: "no-store",
    });

  let res = await attempt(token);
  // The installation is scoped to the engine repo; if that scope is refused for
  // someone else's public repo, the anonymous read still succeeds.
  if (token && (res.status === 401 || res.status === 403)) {
    res = await attempt(null);
  }
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new GitHubApiError(`GET ${path} → ${res.status}`, res.status);
  }
  return (await res.json()) as T;
}

/** Whether a path already exists in the engine repo (e.g. slug already taken). */
export async function pathExists(path: string): Promise<boolean> {
  try {
    await gh(
      `/repos/${ENGINE_REPO}/contents/${encodeURIComponent(path).replace(
        /%2F/g,
        "/"
      )}?ref=${ENGINE_BRANCH}`
    );
    return true;
  } catch (e) {
    if (e instanceof GitHubApiError && e.status === 404) return false;
    throw e;
  }
}

async function fileSha(path: string): Promise<string | undefined> {
  try {
    const data = await gh<{ sha: string }>(
      `/repos/${ENGINE_REPO}/contents/${encodeURIComponent(path).replace(
        /%2F/g,
        "/"
      )}?ref=${ENGINE_BRANCH}`
    );
    return data.sha;
  } catch (e) {
    if (e instanceof GitHubApiError && e.status === 404) return undefined;
    throw e;
  }
}

/** Create or update a single file in the engine repo. */
export async function putFile(
  path: string,
  content: string,
  message: string
): Promise<void> {
  assertWritable(`write ${path}`);
  const sha = await fileSha(path);
  await gh(
    `/repos/${ENGINE_REPO}/contents/${encodeURIComponent(path).replace(
      /%2F/g,
      "/"
    )}`,
    {
      method: "PUT",
      body: JSON.stringify({
        message,
        content: Buffer.from(content, "utf-8").toString("base64"),
        branch: ENGINE_BRANCH,
        ...(sha ? { sha } : {}),
      }),
    }
  );
}

/** Get the decoded content of a file from the engine repo. Returns null if not found. */
export async function getFileContent(path: string): Promise<string | null> {
  try {
    const data = await gh<{ content: string }>(
      `/repos/${ENGINE_REPO}/contents/${encodeURIComponent(path).replace(/%2F/g, "/")}?ref=${ENGINE_BRANCH}`
    );
    return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf-8");
  } catch (e) {
    if (e instanceof GitHubApiError && e.status === 404) return null;
    throw e;
  }
}

/** List files in a directory of the engine repo. Returns [] if not found. */
export async function listDirectory(path: string): Promise<{ name: string; sha: string }[]> {
  try {
    const data = await gh<{ name: string; sha: string; type: string }[]>(
      `/repos/${ENGINE_REPO}/contents/${encodeURIComponent(path).replace(/%2F/g, "/")}?ref=${ENGINE_BRANCH}`
    );
    return Array.isArray(data) ? data.filter((f) => f.type === "file") : [];
  } catch (e) {
    if (e instanceof GitHubApiError && e.status === 404) return [];
    throw e;
  }
}

/** Delete a file from the engine repo. No-op if it doesn't exist. */
export async function deleteFile(path: string, message: string): Promise<void> {
  assertWritable(`delete ${path}`);
  const sha = await fileSha(path);
  if (!sha) return;
  await gh(
    `/repos/${ENGINE_REPO}/contents/${encodeURIComponent(path).replace(/%2F/g, "/")}`,
    {
      method: "DELETE",
      body: JSON.stringify({ message, sha, branch: ENGINE_BRANCH }),
    }
  );
}

/** The web form can only dispatch private trials. */
export async function dispatchTrial({
  tool, repo, ref, refLabel, dispatchId, platformOverride,
}: {
  tool: string;
  repo: string;
  ref: string;
  refLabel: string;
  dispatchId: string;
  platformOverride?: string;
}): Promise<void> {
  await gh(
    `/repos/${ENGINE_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
    {
      method: "POST",
      body: JSON.stringify({
        ref: ENGINE_BRANCH,
        inputs: {
          tool,
          repo,
          ref,
          ...(refLabel ? { ref_label: refLabel } : {}),
          ...(platformOverride ? { platform_override: platformOverride } : {}),
          dispatch_id: dispatchId,
          mode: "trial",
          publish: "false",
        },
      }),
    }
  );
}

/**
 * A raw (non-JSON) download from the GitHub API on the installation token.
 * Artifact zips come back as a redirect to short-lived blob storage; fetch
 * follows it, and the Authorization header must not follow along.
 */
export async function ghBinary(path: string): Promise<ArrayBuffer> {
  const token = await getInstallationToken();
  const res = await fetch(`${API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    redirect: "follow",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new GitHubApiError(`GET ${path} → ${res.status}`, res.status);
  }
  return res.arrayBuffer();
}

export interface WorkflowArtifact {
  id: number;
  name: string;
  size_in_bytes: number;
  expired: boolean;
}

/** The artifacts a run uploaded (a trial's report lives in one of them). */
export async function listRunArtifacts(runId: number): Promise<WorkflowArtifact[]> {
  const data = await gh<{ artifacts: WorkflowArtifact[] }>(
    `/repos/${ENGINE_REPO}/actions/runs/${runId}/artifacts?per_page=50`
  );
  return data.artifacts ?? [];
}

export interface WorkflowRun {
  id: number;
  name: string;
  status: string; // queued | in_progress | completed
  conclusion: string | null; // success | failure | cancelled | null
  html_url: string;
  created_at: string;
  run_started_at?: string;
}

/** Find a completed or running trial-promotion workflow run by trial_id. */
export async function findPromoteRunByTrialId(
  trialId: string
): Promise<WorkflowRun | null> {
  const data = await gh<{ workflow_runs: WorkflowRun[] }>(
    `/repos/${ENGINE_REPO}/actions/workflows/${PROMOTE_WORKFLOW_FILE}/runs?event=workflow_dispatch&per_page=30`
  );
  const match = data.workflow_runs.find((r) => r.name?.includes(`[${trialId}]`));
  return match ?? null;
}

/** Promote a completed 30-day trial artifact to gh-pages without re-running Docker. */
export async function dispatchPromoteTrial({
  trialId,
}: {
  trialId: string;
}): Promise<void> {
  assertWritable(`promote trial ${trialId}`);
  await gh(
    `/repos/${ENGINE_REPO}/actions/workflows/${PROMOTE_WORKFLOW_FILE}/dispatches`,
    {
      method: "POST",
      body: JSON.stringify({
        ref: ENGINE_BRANCH,
        inputs: {
          trial_id: trialId,
        },
      }),
    }
  );
}

/**
 * Find the run for a dispatch by matching the unique dispatch id, which the
 * workflow surfaces via `run-name` (a dispatch does not return a run id, §10).
 */
export async function findRunByDispatchId(
  dispatchId: string
): Promise<WorkflowRun | null> {
  const data = await gh<{ workflow_runs: WorkflowRun[] }>(
    `/repos/${ENGINE_REPO}/actions/workflows/${WORKFLOW_FILE}/runs?event=workflow_dispatch&per_page=40`
  );
  const match = data.workflow_runs.find((r) => r.name?.includes(dispatchId));
  return match ?? null;
}
