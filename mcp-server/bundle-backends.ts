// Docs MCP backends that serve the bundle built by build-bundle.mjs from
// memory, so the self-hosted server needs no network access.
import type { DocsMcpBackends } from "@/lib/docs-mcp-server";
import { AGENT_FOOTER_MARKER } from "@/lib/agent-instructions-footer";
import { docsMarkdownUrl } from "@/lib/docs-mcp-tools";
import { type DocsBundleManifest, readDocsBundle } from "./bundle-format";
import { loadSearchIndex, SEARCH_INDEX_VERSION } from "./search-index";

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
  /** Origin of the page URLs returned to clients, e.g. https://langfuse.com. */
  publicBaseUrl: string;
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

  const backends: DocsMcpBackends = {
    search: async (query) => index.search(query),
    getPageMarkdown: async (pathname) => {
      // The same URL the hosted server fetches; its path is the page's key.
      const url = docsMarkdownUrl(pathname, publicBaseUrl);
      const markdown = pages.get(
        decodePath(new URL(url).pathname).replace(/\.md$/, ""),
      );
      if (markdown === undefined) {
        throw new Error(`Failed to fetch ${url}: 404`);
      }
      return { markdown, url };
    },
    getOverview: async () => llmsTxt,
  };

  return { backends, manifest };
};
