"use strict";

const fs = require("fs");
const path = require("path");
const { promisify } = require("util");
const { URL } = require("url");
const xml2js = require("xml2js");
const { checkLink, fetchUrl, mapPool } = require("./lib/check-http");

const DEFAULT_SITEMAP_URL = "http://langfuse.com/sitemap-0.xml";
const DEFAULT_LOCAL_SERVER_BASE = "http://localhost:3333";
const DEFAULT_REMOVED_PAGES_PATH = path.resolve(
  __dirname,
  "../lib/removed-pages.txt",
);
const LANGFUSE_DOMAIN = "langfuse.com";
const REQUEST_TIMEOUT = 10000;
const MAX_CONCURRENT_REQUESTS = 16;

function getSitemapUrl(sitemapUrl = process.env.SITEMAP_URL) {
  return sitemapUrl || DEFAULT_SITEMAP_URL;
}

function getLocalServerBase(baseUrl = process.env.SITEMAP_CHECK_BASE) {
  return (baseUrl || DEFAULT_LOCAL_SERVER_BASE).replace(/\/$/, "");
}

function getRemovedPagesPath(filePath = process.env.REMOVED_PAGES_PATH) {
  return filePath || DEFAULT_REMOVED_PAGES_PATH;
}

function normalizePathname(urlOrPath) {
  let pathname = new URL(urlOrPath, "https://langfuse.com").pathname;

  if (pathname.length > 1) {
    pathname = pathname.replace(/\/+$/, "");
    if (pathname === "") {
      pathname = "/";
    }
  }

  return pathname;
}

function parseRemovedPages(content, sourceLabel = "lib/removed-pages.txt") {
  const lines = content.split(/\r?\n/);
  const entries = [];
  const seen = new Map();
  const errors = [];

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const trimmed = rawLine.trim();

    if (trimmed === "" || trimmed.startsWith("#")) {
      return;
    }

    if (
      /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) ||
      trimmed.startsWith("//")
    ) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must be a path without a host or protocol (e.g. /handbook/perks-and-pay)`,
      );
      return;
    }

    if (!trimmed.startsWith("/")) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must start with "/" (no host or protocol)`,
      );
      return;
    }

    if (trimmed.includes("://")) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must not contain a protocol or host`,
      );
      return;
    }

    if (/\s/.test(trimmed)) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must be a single exact path without whitespace or inline comments`,
      );
      return;
    }

    if (trimmed.includes("*")) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must be an exact path (globs are not allowed)`,
      );
      return;
    }

    if (trimmed.includes("?") || trimmed.includes("#")) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must be a pathname without query strings or fragments`,
      );
      return;
    }

    if (trimmed === "/") {
      errors.push(
        `Line ${lineNumber}: "/" is not allowed (paths must not have a trailing slash)`,
      );
      return;
    }

    if (trimmed.endsWith("/")) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must not have a trailing slash`,
      );
      return;
    }

    if (trimmed.includes("//")) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must not contain empty path segments ("//")`,
      );
      return;
    }

    if (trimmed.includes("\\")) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must use forward slashes only`,
      );
      return;
    }

    if (
      trimmed.split("/").some((segment) => segment === "." || segment === "..")
    ) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" must not contain "." or ".." path segments`,
      );
      return;
    }

    if (seen.has(trimmed)) {
      errors.push(
        `Line ${lineNumber}: "${trimmed}" is a duplicate of line ${seen.get(trimmed)}`,
      );
      return;
    }

    seen.set(trimmed, lineNumber);
    entries.push(trimmed);
  });

  if (errors.length > 0) {
    throw new Error(
      `Invalid entries in ${sourceLabel}:\n${errors.map((e) => `  - ${e}`).join("\n")}`,
    );
  }

  return entries;
}

function loadRemovedPages(filePath = getRemovedPagesPath()) {
  let content;
  try {
    content = fs.readFileSync(filePath, "utf8");
  } catch (error) {
    throw new Error(
      `Failed to read removed pages allowlist at ${filePath}: ${error.message}`,
    );
  }

  return parseRemovedPages(content, filePath);
}

async function parseSitemap(xmlContent) {
  const parser = new xml2js.Parser();
  const parseString = promisify(parser.parseString.bind(parser));
  const result = await parseString(xmlContent);
  const urls = [];

  if (result.urlset && result.urlset.url) {
    for (const urlEntry of result.urlset.url) {
      if (urlEntry.loc && urlEntry.loc[0]) {
        urls.push(urlEntry.loc[0]);
      }
    }
  }

  return urls;
}

function filterAndConvertUrls(urls, localServerBase = getLocalServerBase()) {
  return urls
    .filter((url) => url.includes(LANGFUSE_DOMAIN))
    .map((url) =>
      url
        .replace(`https://${LANGFUSE_DOMAIN}`, localServerBase)
        .replace(`http://${LANGFUSE_DOMAIN}`, localServerBase),
    );
}

function localHostnamesFromBase(baseUrl) {
  try {
    return new Set([new URL(baseUrl).hostname, "localhost", "127.0.0.1"]);
  } catch {
    return new Set(["localhost", "127.0.0.1"]);
  }
}

async function checkUrl(url, { localHostnames, checkLinkFn = checkLink } = {}) {
  const response = await checkLinkFn(url, REQUEST_TIMEOUT, {
    localHostnames,
    followRedirects: true,
  });
  const isError = response.status === "dead";

  return {
    url,
    statusCode: response.statusCode,
    success: !isError,
    error: isError ? response.error || `HTTP ${response.statusCode}` : null,
    method: response.method,
  };
}

async function checkStaleRemovedPages(
  removedPages,
  localServerBase,
  { localHostnames, checkLinkFn = checkLink, silent = false } = {},
) {
  if (removedPages.length === 0) {
    return [];
  }

  if (!silent) {
    console.log(
      `\nChecking ${removedPages.length} removed-pages allowlist entries against local server...`,
    );
  }

  const results = await mapPool(
    removedPages,
    MAX_CONCURRENT_REQUESTS,
    async (entryPath) => {
      const url = `${localServerBase}${entryPath}`;
      const result = await checkUrl(url, { localHostnames, checkLinkFn });
      if (result.statusCode === 0) {
        throw new Error(
          `Failed to check removed-pages entry "${entryPath}" (${url}): ${result.error}`,
        );
      }
      return {
        path: entryPath,
        ...result,
      };
    },
  );

  return results
    .filter((result) => result.statusCode >= 200 && result.statusCode < 300)
    .map((result) => ({
      path: result.path,
      url: result.url,
      statusCode: result.statusCode,
      method: result.method,
    }));
}

async function runSitemapCheck(options = {}) {
  const sitemapUrl = options.sitemapUrl || getSitemapUrl();
  const localServerBase = getLocalServerBase(options.baseUrl);
  const removedPagesPath = options.removedPagesPath || getRemovedPagesPath();
  const fetchSitemap = options.fetchUrl || fetchUrl;
  const checkLinkFn = options.checkLink || checkLink;
  const localHostnames = localHostnamesFromBase(localServerBase);
  const silent = options.silent === true;

  const removedPages = loadRemovedPages(removedPagesPath);
  const removedPagesSet = new Set(removedPages);

  if (!silent) {
    console.log(`Fetching sitemap from: ${sitemapUrl}`);
  }

  const sitemapResponse = await fetchSitemap(sitemapUrl, REQUEST_TIMEOUT);
  if (sitemapResponse.statusCode !== 200) {
    throw new Error(
      `Failed to fetch sitemap: HTTP ${sitemapResponse.statusCode}`,
    );
  }

  if (!silent) {
    console.log("Parsing sitemap XML...");
  }
  const urls = await parseSitemap(sitemapResponse.data);
  if (!silent) {
    console.log(`Found ${urls.length} URLs in sitemap`);
  }

  const localUrls = filterAndConvertUrls(urls, localServerBase);
  if (!silent) {
    console.log(
      `Filtered to ${localUrls.length} Langfuse.com URLs to check against local server`,
    );
  }

  let results = [];
  if (localUrls.length === 0) {
    if (!silent) {
      console.log("No Langfuse.com URLs found in sitemap");
    }
  } else {
    if (!silent) {
      console.log(
        `\nChecking ${localUrls.length} URLs against local server ` +
          `(${MAX_CONCURRENT_REQUESTS} concurrent, HEAD with GET fallback)...`,
      );
    }

    results = await mapPool(
      localUrls,
      MAX_CONCURRENT_REQUESTS,
      async (url, index) => {
        const result = await checkUrl(url, { localHostnames, checkLinkFn });
        if (
          !silent &&
          ((index + 1) % 100 === 0 || index + 1 === localUrls.length)
        ) {
          console.log(`Checked ${index + 1}/${localUrls.length} sitemap URLs`);
        }
        return {
          ...result,
          pathname: normalizePathname(url),
        };
      },
    );
  }

  const successes = [];
  const allowedRemovals = [];
  const failures = [];

  for (const result of results) {
    if (result.success) {
      successes.push(result);
    } else if (removedPagesSet.has(result.pathname)) {
      allowedRemovals.push(result);
    } else {
      failures.push(result);
    }
  }

  const staleEntries = await checkStaleRemovedPages(
    removedPages,
    localServerBase,
    { localHostnames, checkLinkFn, silent },
  );

  return {
    ok: failures.length === 0 && staleEntries.length === 0,
    failures,
    successes,
    allowedRemovals,
    staleEntries,
    urlsChecked: results.length,
  };
}

function reportSitemapResults(result) {
  const allowedRemovals = result.allowedRemovals || [];
  const staleEntries = result.staleEntries || [];

  console.log(`\n=== Results ===`);
  console.log(`✅ Successful: ${result.successes.length}`);
  if (allowedRemovals.length > 0) {
    console.log(`ℹ️ Allowed removals: ${allowedRemovals.length}`);
  }
  console.log(`❌ Failed: ${result.failures.length}`);
  if (staleEntries.length > 0) {
    console.log(`❌ Stale removed-pages entries: ${staleEntries.length}`);
  }

  if (allowedRemovals.length > 0) {
    console.log("\n=== Allowed Removals ===");
    allowedRemovals.forEach((removal) => {
      console.log(`ℹ️ ${removal.pathname} (${removal.url}) - allowed removal`);
    });
  }

  if (result.failures.length > 0) {
    console.log("\n=== Failed URLs ===");
    result.failures.forEach((failure) => {
      console.log(`❌ ${failure.url} - ${failure.error}`);
    });
    console.log(
      `\nTo intentionally remove a page without a redirect, add its path to lib/removed-pages.txt ` +
        `(or add a redirect in lib/redirects.js).`,
    );
  }

  if (staleEntries.length > 0) {
    console.log("\n=== Stale Entries in lib/removed-pages.txt ===");
    staleEntries.forEach((entry) => {
      console.log(
        `❌ ${entry.path} (${entry.url}) resolved with HTTP ${entry.statusCode} - remove this entry from lib/removed-pages.txt`,
      );
    });
  }

  if (!result.ok) {
    const reasons = [];
    if (result.failures.length > 0) {
      reasons.push(`${result.failures.length} URLs are broken`);
    }
    if (staleEntries.length > 0) {
      reasons.push(
        `${staleEntries.length} entries in lib/removed-pages.txt resolved and must be removed`,
      );
    }
    console.log(`\n❌ Sitemap check failed: ${reasons.join("; ")}`);
  } else {
    console.log("\n✅ All sitemap URLs are working correctly!");
  }
}

async function main() {
  try {
    const result = await runSitemapCheck();
    reportSitemapResults(result);
    if (!result.ok) {
      process.exit(1);
    }
  } catch (error) {
    console.error("Error during sitemap check:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  DEFAULT_REMOVED_PAGES_PATH,
  DEFAULT_SITEMAP_URL,
  MAX_CONCURRENT_REQUESTS,
  checkStaleRemovedPages,
  checkUrl,
  filterAndConvertUrls,
  getLocalServerBase,
  getRemovedPagesPath,
  getSitemapUrl,
  loadRemovedPages,
  normalizePathname,
  parseRemovedPages,
  parseSitemap,
  reportSitemapResults,
  runSitemapCheck,
};
