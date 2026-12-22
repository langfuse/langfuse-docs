// Where the self-hosted Docs MCP points readers. With a public base URL
// (https://langfuse.com by default), results link to the pages on that site.
// With none (DOCS_PUBLIC_LINKS=false), they carry docs paths instead, which
// getLangfuseDocsPage accepts, and no link leads to langfuse.com.

/** Origin of the links the bundled Markdown and llms.txt are written with. */
export const LANGFUSE_DOCS_ORIGIN = "https://langfuse.com";

/** A page's link: its URL on the public site, or its docs path. */
export const docsLink = (path: string, publicBaseUrl: string | null) =>
  publicBaseUrl ? new URL(path, publicBaseUrl).href : path;

/**
 * Without a public base URL, turns Markdown links to langfuse.com pages into
 * docs paths. Only link targets change; code samples that mention
 * langfuse.com URLs stay as written.
 */
export const withDocsLinks = (
  markdown: string,
  publicBaseUrl: string | null,
) =>
  publicBaseUrl
    ? markdown
    : markdown
        .replaceAll(`](${LANGFUSE_DOCS_ORIGIN}/`, "](/")
        .replaceAll(`](${LANGFUSE_DOCS_ORIGIN})`, "](/)");
