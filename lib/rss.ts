// Shared helpers for the RSS feeds (app/changelog/rss.xml, app/docs/roadmap/rss.xml).

export const SITE_URL = "https://langfuse.com";

export type RssFeed = { path: string; title: string };

export const CHANGELOG_RSS: RssFeed = {
  path: "/changelog/rss.xml",
  title: "Langfuse Changelog",
};

export const ROADMAP_RSS: RssFeed = {
  path: "/docs/roadmap/rss.xml",
  title: "Langfuse Roadmap",
};

/** The feed a page advertises via `<link rel="alternate">`, if any. */
export function rssFeedForPage(pagePath: string): RssFeed | undefined {
  if (pagePath === "/changelog" || pagePath.startsWith("/changelog/")) {
    return CHANGELOG_RSS;
  }
  if (pagePath === "/docs/roadmap") return ROADMAP_RSS;
  return undefined;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function absoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, SITE_URL).toString();
}

export function rssResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
