// Full-text search over the bundled docs Markdown, used by the self-hosted
// Docs MCP in place of Inkeep. The index is built once at image build time
// (build-index.ts) and loaded from JSON at startup (bundle-backends.ts).
import MiniSearch, { type Options, type SearchResult } from "minisearch";
import { stemmer } from "stemmer";
import { docsLink, withDocsLinks } from "./docs-links";

export const SEARCH_INDEX_VERSION = 1;

export type DocsPage = {
  /** Page path without `.md`, e.g. /docs/observability/overview. */
  path: string;
  markdown: string;
};

type DocsChunk = {
  id: string;
  path: string;
  title: string;
  heading: string;
  text: string;
};

const MAX_RESULT_PAGES = 5;
const MAX_SECTIONS_PER_PAGE = 2;
const MAX_SECTION_CHARS = 2_000;
const MAX_CHUNK_CHARS = 2_000;

// Sections that answer "how do I" questions rank above news and internal
// pages with the same words.
const SECTION_BOOST: Record<string, number> = {
  docs: 1.2,
  "self-hosting": 1.2,
  integrations: 1.1,
  faq: 1.0,
  guides: 0.9,
  security: 0.9,
  academy: 0.8,
  workshop: 0.8,
  resources: 0.7,
  compare: 0.6,
  blog: 0.5,
  changelog: 0.4,
  users: 0.3,
  handbook: 0.3,
};
const DEFAULT_SECTION_BOOST = 0.6;

const STOP_WORDS = new Set(
  "a an and are as at be by can do does for from how i in is it my of on or should the this to use using what when where which why with you your".split(
    " ",
  ),
);

// Splits on whitespace and punctuation like MiniSearch's default tokenizer,
// and also keeps identifiers whole (LANGFUSE_BASE_URL, langfuse.openai,
// @langfuse/tracing), so env vars, imports and error codes match exactly.
const tokenize = (text: string): string[] => {
  const parts = text.split(/[\n\r\p{Z}\p{P}]+/u);
  const identifiers = text.match(/[\p{L}\p{N}]+(?:[._\-/][\p{L}\p{N}]+)+/gu);
  return identifiers ? parts.concat(identifiers) : parts;
};

// Porter-stems plain words (traces, tracing -> trace), so a query matches
// other forms of its words. Identifiers stay as written, so env vars and
// imports still match exactly.
const processTerm = (term: string): string | null => {
  const lower = term.toLowerCase();
  if (lower.length < 2 || STOP_WORDS.has(lower)) return null;
  return /^[a-z]+$/.test(lower) ? stemmer(lower) : lower;
};

// "Langfuse" is in most queries and on every page, so it only adds noise to
// the ranking. It is dropped from a query that has other words; a query for
// just "Langfuse" still searches for it. Identifiers that contain it
// (@langfuse/tracing, langfuse.openai) are kept whole by the tokenizer.
const BRAND_TERM = "langfuse";
const processQueryTerm = (term: string): string | null =>
  term.toLowerCase() === BRAND_TERM ? null : processTerm(term);
const hasNonBrandTerms = (query: string) =>
  tokenize(query).some((term) => processQueryTerm(term) !== null);

const MINISEARCH_OPTIONS: Options<DocsChunk> = {
  // The path carries the page's topic (/self-hosting/deployment/docker-compose).
  fields: ["title", "heading", "text", "path"],
  // Section text is not stored: results re-cut the page from the bundled
  // Markdown, which keeps the index and the server's memory about half as big.
  storeFields: ["path", "title", "heading"],
  tokenize,
  processTerm,
};

const parseFrontmatterTitle = (markdown: string): string | undefined => {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const title = match?.[1].match(/^title:\s*(.+)$/m)?.[1].trim();
  return title?.replace(/^["']|["']$/g, "");
};

const stripFrontmatter = (markdown: string) =>
  markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");

/**
 * Splits a page into sections at `#`, `##` and `###` headings outside code
 * fences, so a result points at the part of the page that matched.
 * `footerMarker` cuts off the agent footer that copy_md_sources.js appends to
 * every page, which would otherwise match every query about MCP or skills.
 */
export const chunkDocsPage = (
  page: DocsPage,
  footerMarker?: string,
): DocsChunk[] => {
  let body = stripFrontmatter(page.markdown);
  if (footerMarker && body.includes(footerMarker)) {
    body = body.slice(0, body.indexOf(footerMarker));
  }
  const sections: { heading: string; lines: string[] }[] = [
    { heading: "", lines: [] },
  ];
  let inFence = false;
  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const heading = !inFence && line.match(/^#{1,3}\s+(.+?)\s*#*\s*$/);
    if (heading) {
      sections.push({ heading: heading[1], lines: [] });
    } else {
      sections[sections.length - 1].lines.push(line);
    }
  }
  const h1 = sections.find((section) => section.heading)?.heading;
  const title = parseFrontmatterTitle(page.markdown) ?? h1 ?? page.path;
  return sections.flatMap((section, index) => {
    const heading = section.heading === title ? "" : section.heading;
    const text = section.lines.join("\n").trim();
    if (!text && !heading) return [];
    const windows = splitIntoWindows(text);
    return windows.map((windowText, windowIndex) => ({
      id:
        windows.length === 1
          ? `${page.path}#${index}`
          : `${page.path}#${index}.${windowIndex}`,
      path: page.path,
      title,
      heading,
      text: windowText,
    }));
  });
};

// Long sections (hook scripts, env-var tables, dependents lists) match many
// generic terms of a long query, and their sum outranks the short page that
// matches its one distinctive term. Indexing them in windows of whole lines
// keeps each chunk about as long as a typical section.
const splitIntoWindows = (text: string): string[] => {
  if (text.length <= MAX_CHUNK_CHARS) return [text];
  const windows: string[] = [];
  let current = "";
  for (const line of text.split("\n")) {
    if (current && current.length + line.length + 1 > MAX_CHUNK_CHARS) {
      windows.push(current.trim());
      current = "";
    }
    current += `${line}\n`;
  }
  if (current.trim()) windows.push(current.trim());
  return windows.filter(Boolean);
};

export const buildSearchIndex = (
  pages: DocsPage[],
  footerMarker?: string,
): { json: string; chunkCount: number } => {
  const index = new MiniSearch<DocsChunk>(MINISEARCH_OPTIONS);
  const chunks = pages.flatMap((page) => chunkDocsPage(page, footerMarker));
  index.addAll(chunks);
  return { json: JSON.stringify(index), chunkCount: chunks.length };
};

const sectionBoost = (path: string) =>
  SECTION_BOOST[path.split("/")[1] ?? ""] ?? DEFAULT_SECTION_BOOST;

const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max).trimEnd()}\n\n[…]` : text;

export type DocsSearchIndex = {
  search: (query: string) => {
    answer: string;
    metadata: Record<string, unknown>;
  };
};

export const loadSearchIndex = (
  json: string,
  {
    publicBaseUrl,
    pages: pageMarkdown,
    footerMarker,
  }: {
    /** Origin of result links; null returns docs paths instead. */
    publicBaseUrl: string | null;
    /** Page Markdown by path, the pages the index was built from. */
    pages: Map<string, string>;
    /** The footer marker the index was built with. */
    footerMarker?: string;
  },
): DocsSearchIndex => {
  const index = MiniSearch.loadJSON<DocsChunk>(json, MINISEARCH_OPTIONS);

  return {
    search: (query) => {
      const hits = index.search(query, {
        boost: { title: 3, heading: 2, path: 2 },
        boostDocument: (_id, _term, stored) =>
          sectionBoost(String(stored?.path ?? "")),
        // No prefix or fuzzy matching: stemming covers word forms, while
        // prefix and edit-distance variants (trace -> traceparent,
        // tracing -> tracking) outrank the page that answers.
        combineWith: "OR",
        processTerm: hasNonBrandTerms(query) ? processQueryTerm : processTerm,
        // Stronger length normalisation than MiniSearch's default b: 0.7, so a
        // long chunk needs more than many weak matches to outrank a short one.
        bm25: { k: 1.2, b: 0.9, d: 0.5 },
      });

      // Group sections by page, in order of each page's best section.
      const pages = new Map<string, SearchResult[]>();
      for (const hit of hits) {
        const sections = pages.get(hit.path);
        if (sections) {
          if (sections.length < MAX_SECTIONS_PER_PAGE) sections.push(hit);
        } else if (pages.size < MAX_RESULT_PAGES) {
          pages.set(hit.path, [hit]);
        }
      }

      if (pages.size === 0) {
        return {
          answer: "No results found",
          metadata: { backend: "local-full-text", query, results: [] },
        };
      }

      const results = [...pages.entries()].map(([path, sections]) => {
        const chunks = new Map(
          chunkDocsPage(
            { path, markdown: pageMarkdown.get(path) ?? "" },
            footerMarker,
          ).map((chunk) => [chunk.id, chunk.text]),
        );
        return {
          title: String(sections[0].title),
          path,
          link: docsLink(path, publicBaseUrl),
          sections: sections.map((section) => ({
            heading: String(section.heading),
            score: section.score,
            text: withDocsLinks(
              chunks.get(String(section.id)) ?? "",
              publicBaseUrl,
            ),
          })),
        };
      });

      const answer = [
        `Top ${results.length} matching Langfuse docs pages for "${query}" (full-text search). Read a whole page with getLangfuseDocsPage.`,
        ...results.map((result, index) =>
          [
            `## ${index + 1}. ${result.title}`,
            publicBaseUrl ? `URL: ${result.link}` : `Path: ${result.path}`,
            ...result.sections.map((section) =>
              [
                section.heading ? `### ${section.heading}` : "",
                truncate(section.text, MAX_SECTION_CHARS),
              ]
                .filter(Boolean)
                .join("\n\n"),
            ),
          ].join("\n\n"),
        ),
      ].join("\n\n");

      return {
        answer,
        metadata: {
          backend: "local-full-text",
          query,
          results: results.map((result) => ({
            path: result.path,
            ...(publicBaseUrl ? { url: result.link } : {}),
            title: result.title,
            sections: result.sections.map((section) => ({
              heading: section.heading,
              score: section.score,
            })),
          })),
        },
      };
    },
  };
};
