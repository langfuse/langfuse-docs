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
        streetAddress: "Karl-Liebknecht-Straße 29A",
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

export type AuthorEntry = {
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

// Resolves a frontmatter name (key, first name, or full name). A first name
// shared by several authors is ambiguous and resolves to nobody rather than
// guessing, so the schema never names the wrong person.
function findAuthor(name: string): AuthorEntry | undefined {
  if (AUTHORS[name]) return AUTHORS[name];
  const lower = name.toLowerCase();
  const byFirstName = Object.values(AUTHORS).filter(
    (a) => a.firstName.toLowerCase() === lower,
  );
  if (byFirstName.length === 1) return byFirstName[0];
  return Object.values(AUTHORS).find((a) => a.name.toLowerCase() === lower);
}

/**
 * Resolves the authors a page credits. `keys` are the entries passed to the
 * byline (`<BlogHeader authors={[...]}>`) and win when any of them resolves;
 * otherwise the comma-separated frontmatter `author` value is used. Both go
 * through `findAuthor`, matching how the byline resolves them.
 */
export function resolveAuthors(
  keys: string[] | undefined,
  frontmatterAuthor: unknown,
): AuthorEntry[] {
  const resolve = (names: string[]) =>
    names
      .map((n) => n.trim())
      .filter(Boolean)
      .map(findAuthor)
      .filter((a): a is AuthorEntry => Boolean(a));
  const fromHeader = resolve(keys ?? []);
  if (fromHeader.length > 0) return fromHeader;
  return typeof frontmatterAuthor === "string"
    ? resolve(frontmatterAuthor.split(","))
    : [];
}

function buildAuthorPeople(authors: AuthorEntry[]) {
  return authors.map((a) => {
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
  authors = [],
  datePublished,
  dateModified,
  inLanguage,
}: {
  type: ArticleSchemaType;
  url: string;
  headline: string;
  description?: string | null;
  image?: string;
  /** Credited authors; pages without any are attributed to Langfuse. */
  authors?: AuthorEntry[];
  datePublished?: string;
  dateModified?: string;
  inLanguage: string;
}) {
  const people = buildAuthorPeople(authors);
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
