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

async function fetchLatestRelease(repo: string): Promise<ApiResponse> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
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
  });

  if (!response.ok) {
    throw new Error(
      `GitHub API responded with ${response.status} ${response.statusText} for ${repo} (rate limit remaining: ${response.headers.get("x-ratelimit-remaining") ?? "unknown"})`,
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

async function getLatestReleases(): Promise<ApiResponse[] | null> {
  const results = await Promise.allSettled(REPOS.map(fetchLatestRelease));

  const releases: ApiResponse[] = [];
  for (const [index, result] of results.entries()) {
    const repo = REPOS[index];
    if (result.status === "fulfilled") {
      lastKnownReleases.set(repo, result.value);
      releases.push(result.value);
      continue;
    }

    console.error(result.reason);
    const fallback = lastKnownReleases.get(repo);
    if (!fallback) return null;
    releases.push(fallback);
  }

  return releases;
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
