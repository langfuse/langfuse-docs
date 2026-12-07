import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { toHtml } from "hast-util-to-html";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import {
  ROADMAP_RSS,
  SITE_URL,
  absoluteUrl,
  escapeXml,
  rssResponse,
} from "@/lib/rss";

// The feed only depends on content/docs/roadmap.mdx, so it is rendered once at
// build time.
export const dynamic = "force-static";

const ROADMAP_FILE = "content/docs/roadmap.mdx";
const ROADMAP_URL = `${SITE_URL}/docs/roadmap`;

/**
 * Returns the markdown of the "In progress and coming next" section: from its
 * `[#roadmap]` heading up to the next H2. Only edits to this section create a
 * new feed item.
 */
function extractRoadmapSection(source: string): string {
  const lines = source.split("\n");
  const start = lines.findIndex((l) => /^## .*\[#roadmap\]\s*$/.test(l));
  if (start === -1) {
    throw new Error(
      `${ROADMAP_FILE}: no "## … [#roadmap]" heading found; the roadmap RSS feed needs it.`,
    );
  }
  const end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join("\n")
    .trim();
}

function hashSection(section: string): string {
  return createHash("sha256").update(section).digest("hex").slice(0, 12);
}

function git(args: string[]): string {
  return execFileSync("git", args, {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
}

/**
 * Date the roadmap section got its current content: the oldest commit in the
 * newest run of commits whose section hash matches. Undefined when git history
 * can't tell, e.g. on a shallow clone whose boundary still has this content, so
 * the feed never shows a made-up date.
 */
function sectionChangedAt(currentHash: string): string | undefined {
  try {
    const shallowFile = git(["rev-parse", "--git-path", "shallow"]);
    const shallowCommits = new Set(
      existsSync(shallowFile)
        ? readFileSync(shallowFile, "utf-8").split("\n").filter(Boolean)
        : [],
    );
    const commits = git(["log", "--format=%H %cI", "--", ROADMAP_FILE])
      .split("\n")
      .filter(Boolean)
      .map((line) => line.split(" ") as [string, string]);

    let changedAt: string | undefined;
    for (const [sha, date] of commits) {
      const section = extractRoadmapSection(
        git(["show", `${sha}:${ROADMAP_FILE}`]),
      );
      if (hashSection(section) !== currentHash) return changedAt;
      // History before a shallow boundary is missing, so the content may be older.
      if (shallowCommits.has(sha)) return undefined;
      changedAt = date;
    }
    return changedAt;
  } catch {
    return undefined;
  }
}

type MdastNode = { type: string; url?: string; children?: MdastNode[] };

function absolutizeLinks(node: MdastNode): void {
  if ((node.type === "link" || node.type === "definition") && node.url) {
    node.url = absoluteUrl(node.url);
  }
  node.children?.forEach(absolutizeLinks);
}

function sectionToHtml(section: string): string {
  // Drop Fumadocs heading anchors such as `### Foo [#foo]`.
  const markdown = section.replace(/^(#{1,6} .*?)\s*\[#[^\]]+\]\s*$/gm, "$1");
  const processor = remark().use(remarkGfm).use(remarkRehype);
  const mdast = processor.parse(markdown) as MdastNode;
  absolutizeLinks(mdast);
  // Raw HTML and JSX in the markdown are dropped by remark-rehype.
  const hast = processor.runSync(
    mdast as Parameters<typeof processor.runSync>[0],
  );
  return toHtml(hast);
}

export function GET() {
  const section = extractRoadmapSection(readFileSync(ROADMAP_FILE, "utf-8"));
  const hash = hashSection(section);
  const changedAt = sectionChangedAt(hash);
  const pubDate = changedAt ? new Date(changedAt).toUTCString() : undefined;
  const title = changedAt
    ? `Roadmap updated on ${new Date(changedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })}`
    : "Roadmap updated";

  const html =
    `<p>The product areas the Langfuse team is currently investing in. ` +
    `This roadmap is directional, not a commitment to ship individual features or dates.</p>\n` +
    sectionToHtml(section);

  const itemLines = [
    `<title>${escapeXml(title)}</title>`,
    `<link>${ROADMAP_URL}</link>`,
    // A new guid for every content change makes readers show each update as a new item.
    `<guid isPermaLink="false">langfuse-roadmap-${hash}</guid>`,
    pubDate && `<pubDate>${pubDate}</pubDate>`,
    `<description>${escapeXml(html)}</description>`,
  ].filter(Boolean);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(ROADMAP_RSS.title)}</title>
    <link>${ROADMAP_URL}</link>
    <description>Updates to the Langfuse roadmap: the product areas the team is currently investing in.</description>
    <language>en-us</language>
    <atom:link href="${SITE_URL}${ROADMAP_RSS.path}" rel="self" type="application/rss+xml" />
    <image>
      <url>${SITE_URL}/apple-touch-icon.png</url>
      <title>${escapeXml(ROADMAP_RSS.title)}</title>
      <link>${ROADMAP_URL}</link>
    </image>
${pubDate ? `    <lastBuildDate>${pubDate}</lastBuildDate>\n` : ""}    <item>
${itemLines.map((l) => `      ${l}`).join("\n")}
    </item>
  </channel>
</rss>
`;

  return rssResponse(xml);
}
