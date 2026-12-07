import { SITE_DEFAULT_OG_DESCRIPTION } from "@/lib/og-url";
import authorsData from "@/data/authors.json";
import { toIsoDate } from "@/lib/iso-date";

const SITE_URL = "https://langfuse.com";
const ORGANIZATION_ID = `${SITE_URL}/#organization`;

// Homepage JSON-LD. Search engines and AI answer engines read it to identify
// Langfuse as a product and a company. Everything stated here is also visible
// on the site (imprint, pricing, GitHub); keep it limited to stable facts.
// Plan prices are deliberately left out so this file never goes stale when
// pricing changes; the offer only states that a free plan exists.
export const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: "Langfuse",
      legalName: "Langfuse GmbH",
      url: SITE_URL,
      logo: `${SITE_URL}/langfuse_logo.png`,
      description: SITE_DEFAULT_OG_DESCRIPTION,
      email: "contact@langfuse.com",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Oranienburgerstraße 91",
        postalCode: "10178",
        addressLocality: "Berlin",
        addressCountry: "DE",
      },
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "contact@langfuse.com",
          url: `${SITE_URL}/support`,
        },
        {
          "@type": "ContactPoint",
          contactType: "sales",
          url: `${SITE_URL}/talk-to-us`,
        },
      ],
      parentOrganization: {
        "@type": "Organization",
        name: "ClickHouse",
        url: "https://clickhouse.com",
      },
      sameAs: [
        "https://github.com/langfuse",
        "https://www.linkedin.com/company/langfuse",
        "https://x.com/langfuse",
        "https://www.youtube.com/@langfuse",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Langfuse",
      url: SITE_URL,
      publisher: { "@id": ORGANIZATION_ID },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "Langfuse",
      description:
        "Open-source AI engineering platform for LLM and agent observability, evaluation, prompt management, and datasets. Available as Langfuse Cloud or self-hosted.",
      url: SITE_URL,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web; self-hosted on Docker or Kubernetes",
      license: "https://github.com/langfuse/langfuse/blob/main/LICENSE",
      softwareHelp: { "@type": "WebPage", url: `${SITE_URL}/docs` },
      publisher: { "@id": ORGANIZATION_ID },
      sameAs: ["https://github.com/langfuse/langfuse"],
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "USD",
        lowPrice: "0",
        url: `${SITE_URL}/pricing`,
        description:
          "Free Hobby plan on Langfuse Cloud and free self-hosting under the MIT license; paid Cloud plans and Enterprise add-ons.",
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// Page-level JSON-LD (articles and FAQ pages)
// ---------------------------------------------------------------------------

// Inlined on every page instead of referencing the homepage node by `@id`
// alone: a crawler reads one page at a time and cannot resolve an `@id` that
// is only defined on another URL.
const PUBLISHER = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "Langfuse",
  url: SITE_URL,
  logo: { "@type": "ImageObject", url: `${SITE_URL}/langfuse_logo.png` },
};

export type ArticleSchemaType = "BlogPosting" | "Article" | "TechArticle";

type AuthorEntry = {
  firstName: string;
  name: string;
  title?: string;
  github?: string;
  linkedin?: string;
  twitter?: string;
};

const AUTHORS = authorsData as Record<string, AuthorEntry>;

/**
 * `datePublished` comes from the frontmatter `date`, `dateModified` from the
 * git-derived `lastModified` that Fumadocs attaches to every page. A page is
 * never modified before it was published, so the later of the two wins.
 */
export function getPageDates(data: { date?: unknown; lastModified?: unknown }) {
  const datePublished = toIsoDate(data.date);
  const lastModified = toIsoDate(data.lastModified);
  const dateModified =
    lastModified && datePublished
      ? new Date(lastModified) > new Date(datePublished)
        ? lastModified
        : datePublished
      : (lastModified ?? datePublished);
  return { datePublished, dateModified };
}

// Same lookup order as `findAuthor` in components/Authors.tsx (key, first
// name, full name), so the schema names the author the page shows. Unknown
// names are skipped instead of throwing.
function findAuthor(name: string): AuthorEntry | undefined {
  const lower = name.toLowerCase();
  return (
    AUTHORS[name] ??
    Object.values(AUTHORS).find((a) => a.firstName.toLowerCase() === lower) ??
    Object.values(AUTHORS).find((a) => a.name.toLowerCase() === lower)
  );
}

/** Resolves a frontmatter `author` value (comma-separated) to author names. */
export function resolveAuthorNames(author: unknown): string[] {
  if (typeof author !== "string") return [];
  return author
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => findAuthor(a)?.name)
    .filter((a): a is string => Boolean(a));
}

function buildAuthorPeople(author: unknown) {
  if (typeof author !== "string") return [];
  return author
    .split(",")
    .map((a) => findAuthor(a.trim()))
    .filter((a): a is AuthorEntry => Boolean(a))
    .map((a) => {
      const sameAs = [
        a.github && `https://github.com/${a.github}`,
        a.linkedin && `https://www.linkedin.com/in/${a.linkedin}`,
        a.twitter && `https://twitter.com/${a.twitter}`,
      ].filter(Boolean);
      return {
        "@type": "Person",
        name: a.name,
        ...(a.title ? { jobTitle: a.title } : {}),
        ...(sameAs.length > 0 ? { url: sameAs[0], sameAs } : {}),
      };
    });
}

function dropUndefined<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as T;
}

export function buildArticleJsonLd({
  type,
  url,
  headline,
  description,
  image,
  author,
  datePublished,
  dateModified,
  inLanguage,
}: {
  type: ArticleSchemaType;
  url: string;
  headline: string;
  description?: string | null;
  image?: string;
  /** Frontmatter `author` value; pages without one are attributed to Langfuse. */
  author?: unknown;
  datePublished?: string;
  dateModified?: string;
  inLanguage: string;
}) {
  const people = buildAuthorPeople(author);
  return dropUndefined({
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${url}#article`,
    headline,
    description: description ?? undefined,
    url,
    mainEntityOfPage: url,
    image,
    datePublished,
    dateModified,
    inLanguage,
    author: people.length > 0 ? people : PUBLISHER,
    publisher: PUBLISHER,
    isPartOf: { "@type": "WebSite", "@id": `${SITE_URL}/#website` },
  });
}

/**
 * Each page in content/faq/all answers one question: its title is the
 * question and its body is the answer, so the page is a one-question
 * FAQPage.
 */
export function buildFaqPageJsonLd({
  url,
  question,
  answer,
  dateModified,
  inLanguage,
}: {
  url: string;
  question: string;
  answer: string;
  dateModified?: string;
  inLanguage: string;
}) {
  return dropUndefined({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    url,
    name: question,
    dateModified,
    inLanguage,
    publisher: PUBLISHER,
    isPartOf: { "@type": "WebSite", "@id": `${SITE_URL}/#website` },
    mainEntity: [
      {
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer, url },
      },
    ],
  });
}

/**
 * Fumadocs' structured data stores each text block as Markdown. JSON-LD
 * answer text is shown as-is, so links keep their label and inline syntax is
 * dropped.
 */
export function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/(^|\s)[*_](\S[^*_]*\S|\S)[*_](?=\s|[.,;:!?)]|$)/g, "$1$2")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}
