import { NextResponse } from "next/server";

const REPOS = [
  "langfuse/langfuse",
  "langfuse/langfuse-python",
  "langfuse/langfuse-js",
];

const GITHUB_REPO_API_URL_RELEASE = (repo: string) =>
  `https://api.github.com/repos/${repo}/releases`;

// Self-hosted Langfuse instances call this route on every UI load, so GitHub
// must only be asked once per hour, independent of traffic.
const REVALIDATE_SECONDS = 3600;

type ApiResponse = {
  repo: string;
  latestRelease?: string;
  publishedAt?: string;
  url?: string;
};

// Last good result per repo on this instance, served when GitHub fails.
const lastKnownReleases = new Map<string, ApiResponse>();

// After a failure, GitHub is not called again until this time, so a rate limit
// can reset instead of being extended by every incoming request.
const DEFAULT_BACKOFF_MS = 60_000;
const MAX_BACKOFF_MS = 10 * 60_000;
const FETCH_TIMEOUT_MS = 10_000;
let backoffUntil = 0;

// Concurrent requests share one refresh instead of each calling GitHub.
let inFlightRefresh: Promise<void> | null = null;

class GitHubError extends Error {
  retryAfterMs: number;

  constructor(message: string, retryAfterMs: number) {
    super(message);
    this.retryAfterMs = retryAfterMs;
  }
}

function getRetryAfterMs(headers: Headers): number {
  const retryAfter = Number(headers.get("retry-after"));
  if (retryAfter > 0) return retryAfter * 1000;
  const reset = Number(headers.get("x-ratelimit-reset"));
  if (headers.get("x-ratelimit-remaining") === "0" && reset > 0) {
    return reset * 1000 - Date.now();
  }
  return DEFAULT_BACKOFF_MS;
}

async function fetchLatestRelease(repo: string): Promise<ApiResponse> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "langfuse.com",
  };

  if (process.env.GITHUB_ACCESS_TOKEN) {
    headers["Authorization"] = `token ${process.env.GITHUB_ACCESS_TOKEN}`;
  }

  // `force-cache` is required because the request sends an Authorization
  // header. Only 200 responses are stored, so a failed refresh keeps the
  // previous cached data.
  const response = await fetch(GITHUB_REPO_API_URL_RELEASE(repo), {
    headers,
    cache: "force-cache",
    next: { revalidate: REVALIDATE_SECONDS },
    // All requests on an instance share this refresh, so a stalled
    // connection must not hold them for long.
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = (await response.text()).slice(0, 300);
    throw new GitHubError(
      `GitHub API responded with ${response.status} ${response.statusText} for ${repo} (rate limit remaining: ${response.headers.get("x-ratelimit-remaining") ?? "unknown"}, retry-after: ${response.headers.get("retry-after") ?? "none"}): ${body}`,
      getRetryAfterMs(response.headers),
    );
  }

  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(`No releases found for ${repo}`);
  }
  const latestRelease = data.find(
    (r: { prerelease?: boolean }) => !r.prerelease,
  );
  if (!latestRelease) {
    throw new Error(`No latest release found for ${repo}`);
  }

  return {
    repo,
    latestRelease: latestRelease.tag_name,
    publishedAt: latestRelease.published_at,
    url: latestRelease.html_url,
  };
}

async function refreshReleases(): Promise<void> {
  const results = await Promise.allSettled(REPOS.map(fetchLatestRelease));

  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") {
      lastKnownReleases.set(REPOS[index], result.value);
      continue;
    }
    console.error(result.reason);
    const retryAfterMs =
      result.reason instanceof GitHubError
        ? result.reason.retryAfterMs
        : DEFAULT_BACKOFF_MS;
    backoffUntil = Math.max(
      backoffUntil,
      Date.now() + Math.min(Math.max(retryAfterMs, 0), MAX_BACKOFF_MS),
    );
  }
}

async function getLatestReleases(): Promise<ApiResponse[] | null> {
  if (Date.now() >= backoffUntil) {
    inFlightRefresh ??= refreshReleases().finally(() => {
      inFlightRefresh = null;
    });
    await inFlightRefresh;
  }

  const releases = REPOS.map((repo) => lastKnownReleases.get(repo));
  if (releases.some((release) => !release)) return null;
  return releases as ApiResponse[];
}

export async function GET() {
  const langfuseReleases = await getLatestReleases();

  if (!langfuseReleases) {
    return NextResponse.json(
      { message: "Latest releases are temporarily unavailable" },
      {
        status: 503,
        headers: { "Cache-Control": "public, s-maxage=60, max-age=60" },
      },
    );
  }

  return NextResponse.json(langfuseReleases, {
    headers: {
      "Cache-Control": `public, s-maxage=${REVALIDATE_SECONDS}, max-age=${REVALIDATE_SECONDS}, stale-if-error=604800`,
    },
  });
}
