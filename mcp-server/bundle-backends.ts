// Docs MCP backends that serve the bundle built by build-bundle.mjs from
// memory, so the self-hosted server needs no network access.
import type { DocsMcpBackends } from "@/lib/docs-mcp-server";
import { AGENT_FOOTER_MARKER } from "@/lib/agent-instructions-footer";
import { docsMarkdownUrl } from "@/lib/docs-mcp-tools";
import { LANGFUSE_DOCS_ORIGIN, withDocsLinks } from "./docs-links";
import { type DocsBundleManifest, readDocsBundle } from "./bundle-format";
import { loadSearchIndex, SEARCH_INDEX_VERSION } from "./search-index";

// The agent footer that copy_md_sources.js appends to every page points
// agents at the public site (its search API, llms.txt, the homepage). Without
// public links, none of it is reachable, so pages are served without it.
const withoutAgentFooter = (markdown: string) => {
  const footer = markdown.indexOf(AGENT_FOOTER_MARKER);
  return footer === -1 ? markdown : markdown.slice(0, footer).trimEnd() + "\n";
};

const decodePath = (pathname: string) => {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
};

export const loadBundleBackends = async ({
  bundleDir,
  publicBaseUrl,
}: {
  bundleDir: string;
  /**
   * Origin of the page URLs returned to clients, e.g. https://langfuse.com.
   * null returns docs paths instead of links.
   */
  publicBaseUrl: string | null;
}): Promise<{ backends: DocsMcpBackends; manifest: DocsBundleManifest }> => {
  const { pages, searchIndexJson, llmsTxt, manifest } =
    await readDocsBundle(bundleDir);
  // An index built with other term processing loads fine but stops matching.
  if (manifest.searchIndexVersion !== SEARCH_INDEX_VERSION) {
    throw new Error(
      `Search index version ${manifest.searchIndexVersion} in ${bundleDir}, expected ${SEARCH_INDEX_VERSION}: rebuild it with pnpm build:mcp-bundle`,
    );
  }
  const index = loadSearchIndex(searchIndexJson, {
    publicBaseUrl,
    pages,
    footerMarker: AGENT_FOOTER_MARKER,
  });

  const overview = withDocsLinks(llmsTxt, publicBaseUrl);
  const backends: DocsMcpBackends = {
    search: async (query) => index.search(query),
    getPageMarkdown: async (pathname) => {
      // The same URL the hosted server fetches; its path is the page's key.
      const markdownUrl = docsMarkdownUrl(
        pathname,
        publicBaseUrl ?? LANGFUSE_DOCS_ORIGIN,
      );
      const markdownPath = decodePath(new URL(markdownUrl).pathname);
      const url = publicBaseUrl ? markdownUrl : markdownPath;
      const markdown = pages.get(markdownPath.replace(/\.md$/, ""));
      if (markdown === undefined) {
        throw new Error(`Failed to fetch ${url}: 404`);
      }
      return {
        markdown: publicBaseUrl
          ? markdown
          : withDocsLinks(withoutAgentFooter(markdown), publicBaseUrl),
        url,
      };
    },
    getOverview: async () => overview,
  };

  return { backends, manifest };
};
