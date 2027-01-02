import "server-only";
import { readFileSync } from "node:fs";
import { toIsoDate } from "@/lib/iso-date";
import type { Metadata } from "next";
import type { TOCItemType } from "fumadocs-core/toc";
import { buildCanonicalUrl, buildOgImageUrl, buildPageUrl } from "@/lib/og-url";
import {
  buildArticleJsonLd,
  buildFaqPageJsonLd,
  getPageDates,
  markdownToPlainText,
  resolveAuthors,
  type ArticleSchemaType,
} from "@/lib/structured-data";
import type { ComponentType } from "react";

type AnySource = {
  getPage: (slug: string[]) => any;
  getPages: () => any[];
  generateParams: () => { slug: string[] }[];
};

type LoadedPage = {
  page: any;
  toc: TOCItemType[];
  MDX: ComponentType<{ components?: Record<string, ComponentType> }>;
};

/**
 * Loads a page from a Fumadocs source by slug.
 * Returns the page, TOC items, and MDX component — or null if not found.
 */
export async function loadPage(
  source: AnySource,
  slug: string[],
): Promise<LoadedPage | null> {
  const page = source.getPage(slug);
  if (!page) return null;

  const data = page.data as any;
  const loaded =
    typeof data.load === "function"
      ? await data.load()
      : { body: data.body, toc: data.toc ?? [] };
  const toc: TOCItemType[] = loaded.toc ?? [];
  const MDX = loaded.body as ComponentType<{
    components?: Record<string, ComponentType>;
  }>;

  return { page, toc, MDX };
}

/**
 * Titles that are too generic to stand alone in an OG image (no parent context).
 * When one of these is the page title and there is a slug parent segment or
 * section title available, we enrich it automatically for the OG card.
 */
const GENERIC_TITLES = new Set([
  "overview",
  "get started",
  "concepts",
  "core concepts",
  "data model",
  "troubleshooting and faq",
  "troubleshooting & faq",
  "mcp server",
]);

const SLUG_WORD_OVERRIDES: Record<string, string> = {
  api: "API",
  sdk: "SDK",
  faq: "FAQ",
  llm: "LLM",
  mcp: "MCP",
  ui: "UI",
};

function slugSegmentToTitle(segment: string): string {
  return segment
    .split("-")
    .map(
      (w) =>
        SLUG_WORD_OVERRIDES[w.toLowerCase()] ??
        w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
}

function enrichOgTitle(
  title: string,
  slug: string[],
  sectionTitle: string,
): string {
  const lower = title.toLowerCase().trim();
  if (!GENERIC_TITLES.has(lower)) return title;

  let context: string;
  if (slug.length >= 2) {
    context = slugSegmentToTitle(slug[slug.length - 2]);
  } else if (slug.length === 0) {
    context = "Langfuse";
  } else {
    context = sectionTitle;
  }

  if (lower === "get started") return `Get Started with ${context}`;
  return `${context} ${title}`;
}

const OG_ARTICLE_SECTIONS = new Set(["blog", "changelog"]);

// Blog posts and customer stories render their byline and date from the
// `<BlogHeader>` props in the MDX body, not from frontmatter, and the two
// disagree on some pages. Reading the props keeps the schema and the visible
// header on one source.
const BLOG_HEADER_SECTIONS = new Set(["blog", "users"]);
const blogHeaderCache = new Map<
  string,
  { authors?: string[]; date?: string }
>();

function readBlogHeaderProps(fullPath: string | undefined): {
  authors?: string[];
  date?: string;
} {
  if (!fullPath) return {};
  const cached = blogHeaderCache.get(fullPath);
  if (cached) return cached;

  let props: { authors?: string[]; date?: string } = {};
  try {
    const header = readFileSync(fullPath, "utf8").match(
      /<BlogHeader\b([\s\S]*?)\/>/,
    )?.[1];
    if (header) {
      const authorList = header.match(/\bauthors=\{\s*\[([^\]]*)\]\s*\}/)?.[1];
      props = {
        authors: authorList
          ? [...authorList.matchAll(/["']([^"']+)["']/g)].map((m) => m[1])
          : undefined,
        date: header.match(/\bdate=["']([^"']+)["']/)?.[1],
      };
    }
  } catch {
    // Unreadable source: fall back to frontmatter.
  }
  blogHeaderCache.set(fullPath, props);
  return props;
}

/** Publication dates and credited authors shared by OG tags and JSON-LD. */
function getArticleFacts(pageData: any, section: string) {
  const header = BLOG_HEADER_SECTIONS.has(section)
    ? readBlogHeaderProps(pageData.info?.fullPath)
    : {};
  return {
    ...getPageDates({
      date: toIsoDate(header.date) ? header.date : pageData.date,
      lastModified: pageData.lastModified,
    }),
    authors: resolveAuthors(header.authors, pageData.author),
  };
}

/** Canonical URL, title, and OG image shared by metadata and JSON-LD. */
function resolvePageSeo(
  page: { data: any },
  section: string,
  sectionTitle: string,
  slug: string[],
  canonicalFallback?: string | null,
) {
  const pageData = page.data;
  const pagePath = `/${section}${slug.length > 0 ? `/${slug.join("/")}` : ""}`;
  const canonicalUrl = buildCanonicalUrl(
    pageData.canonical ?? canonicalFallback ?? pagePath,
  );
  const seoTitle: string = pageData.seoTitle || pageData.title;
  const ogTitle = pageData.seoTitle
    ? seoTitle
    : enrichOgTitle(seoTitle, slug, sectionTitle);
  const ogImage = buildOgImageUrl({
    title: ogTitle,
    description: pageData.description,
    section: sectionTitle,
    staticOgImage: pageData.ogImage,
  });
  return { pagePath, canonicalUrl, seoTitle, ogImage };
}

/**
 * Builds Next.js Metadata for a section page.
 *
 * `opts.canonicalFallback` is consulted *after* `pageData.canonical` but *before*
 * the default `buildPageUrl(pagePath)` — i.e. a last-resort override. Use it for
 * computed canonicals (e.g. guides → cookbook mapping) without trampling an
 * explicit `canonical` field in frontmatter.
 */
export function buildSectionMetadata(
  page: { data: any; url?: string },
  section: string,
  sectionTitle: string,
  slug: string[],
  opts?: {
    canonicalFallback?: string | null;
    languages?: NonNullable<Metadata["alternates"]>["languages"];
    /**
     * The page's real public path, when it differs from the derived
     * `pagePath`. Marketing pages route as `/${section}` but pass `[section]`
     * as their slug, so `pagePath` would double the segment
     * (`/careers/careers`). Used for the markdown alternate only — unlike
     * `canonicalFallback`, which may deliberately point at a *different* page
     * (a cookbook canonicalizing to its docs equivalent) and therefore must
     * not be used to locate this page's own mirror.
     */
    publicPath?: string;
  },
): Metadata {
  const pageData = page.data;
  const { pagePath, canonicalUrl, seoTitle, ogImage } = resolvePageSeo(
    page,
    section,
    sectionTitle,
    slug,
    opts?.canonicalFallback,
  );
  const ogVideoUrl = pageData.ogVideo
    ? pageData.ogVideo.startsWith("http")
      ? pageData.ogVideo
      : buildPageUrl(pageData.ogVideo)
    : null;

  return {
    title: seoTitle,
    description: page.data.description ?? undefined,
    alternates: {
      canonical: canonicalUrl,
      // Advertise the markdown representation of this page, per the llms.txt
      // v2 link relations. Agents that look for it (Codex CLI today) can fetch
      // markdown without guessing a URL scheme; everything else ignores the
      // tag. Built from the page's own public path, never from canonicalUrl,
      // so a page with a `canonical` override still points at its own mirror.
      types: {
        "text/markdown": buildPageUrl(`${opts?.publicPath ?? pagePath}.md`),
        // Let feed readers discover the changelog RSS feed from any entry.
        ...(section === "changelog"
          ? {
              "application/rss+xml": [
                {
                  url: buildPageUrl("/changelog/rss.xml"),
                  title: "Langfuse Changelog",
                },
              ],
            }
          : {}),
      },
      ...(opts?.languages ? { languages: opts.languages } : {}),
    },
    ...(pageData.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      ...(OG_ARTICLE_SECTIONS.has(section)
        ? {
            type: "article" as const,
            publishedTime: getArticleFacts(pageData, section).datePublished,
            modifiedTime: getArticleFacts(pageData, section).dateModified,
            authors: getArticleFacts(pageData, section).authors.map(
              (a) => a.name,
            ),
          }
        : { type: "website" as const }),
      images: [{ url: ogImage }],
      url: canonicalUrl,
      ...(ogVideoUrl ? { videos: [{ url: ogVideoUrl }] } : {}),
    },
    twitter: { images: [{ url: ogImage }] },
  };
}

// schema.org type per section. Blog posts and customer stories are dated
// posts, docs-like sections are technical articles. Sections not listed here
// (marketing pages, index listings) get no page-level JSON-LD.
const ARTICLE_TYPE_BY_SECTION: Record<string, ArticleSchemaType> = {
  blog: "BlogPosting",
  users: "BlogPosting",
  changelog: "Article",
  handbook: "Article",
  resources: "Article",
  compare: "Article",
  docs: "TechArticle",
  "self-hosting": "TechArticle",
  integrations: "TechArticle",
  guides: "TechArticle",
  security: "TechArticle",
  academy: "TechArticle",
  "academy/japan": "TechArticle",
  workshop: "TechArticle",
};

// Sections whose folder index pages are listings rather than articles.
const INDEX_ROOT_SECTIONS = new Set(["resources", "compare"]);

/**
 * Builds the page-level JSON-LD (Article, BlogPosting, TechArticle, or
 * FAQPage) for a section page. Takes the same arguments as
 * `buildSectionMetadata`, so the schema URL always matches the canonical.
 * Returns null for pages that should not carry one: noindex pages, pages
 * whose canonical is another URL, and sections without a schema type.
 */
export function buildSectionJsonLd(
  page: { data: any; path?: string },
  section: string,
  sectionTitle: string,
  slug: string[],
  opts?: { canonicalFallback?: string | null },
): Record<string, unknown> | null {
  const pageData = page.data;
  if (pageData.noindex) return null;

  const { pagePath, canonicalUrl, seoTitle, ogImage } = resolvePageSeo(
    page,
    section,
    sectionTitle,
    slug,
    opts?.canonicalFallback,
  );
  if (canonicalUrl !== buildCanonicalUrl(pagePath)) return null;

  const { datePublished, dateModified, authors } = getArticleFacts(
    pageData,
    section,
  );
  // Japanese translations live under academy/japan or carry a `-jp` slug.
  const inLanguage =
    section === "academy/japan" || slug[slug.length - 1]?.endsWith("-jp")
      ? "ja"
      : "en";

  if (section === "faq") {
    if (slug.length !== 2 || slug[0] !== "all") return null;
    const answer =
      markdownToPlainText(
        (pageData.structuredData?.contents ?? [])
          .map((block: { content: string }) => block.content)
          .join("\n\n"),
      ) || pageData.description;
    if (!answer) return null;
    return buildFaqPageJsonLd({
      url: canonicalUrl,
      question: pageData.title,
      answer,
      dateModified,
      inLanguage,
    });
  }

  const type = ARTICLE_TYPE_BY_SECTION[section];
  if (!type) return null;
  if (
    INDEX_ROOT_SECTIONS.has(section) &&
    (slug.length === 0 || page.path?.endsWith("index.mdx"))
  )
    return null;

  return buildArticleJsonLd({
    type,
    url: canonicalUrl,
    headline: seoTitle,
    description: pageData.description,
    image: ogImage,
    authors,
    datePublished,
    dateModified,
    inLanguage,
  });
}

/**
 * Strip non-serializable values from page data for client context providers.
 */
export function primitiveOnly(
  obj: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) =>
        v === null ||
        typeof v === "string" ||
        typeof v === "number" ||
        typeof v === "boolean" ||
        (Array.isArray(v) && v.every((item) => typeof item !== "function")),
    ),
  );
}
