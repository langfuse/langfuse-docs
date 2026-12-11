"use strict";

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {
  DEFAULT_REMOVED_PAGES_PATH,
  filterAndConvertUrls,
  loadRemovedPages,
  normalizePathname,
  parseRemovedPages,
  parseSitemap,
  runSitemapCheck,
} = require("./check-sitemap-links");

function sitemapXml(paths) {
  const urls = paths.map((loc) => `  <url><loc>${loc}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

async function listen(handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    server,
    port,
    baseUrl: `http://127.0.0.1:${port}`,
  };
}

function withTempRemovedPages(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "removed-pages-test-"));
  const filePath = path.join(dir, "removed-pages.txt");
  fs.writeFileSync(filePath, content, "utf8");
  return {
    filePath,
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function runCli(env) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [path.join(process.cwd(), "scripts/check-sitemap-links.js")],
      {
        env: { ...process.env, ...env },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

test("parses sitemap URLs and rewrites them onto the local server", async () => {
  const urls = await parseSitemap(
    sitemapXml([
      "https://langfuse.com/docs",
      "http://langfuse.com/blog",
      "https://example.com/skip",
    ]),
  );

  assert.deepEqual(filterAndConvertUrls(urls, "http://127.0.0.1:3333"), [
    "http://127.0.0.1:3333/docs",
    "http://127.0.0.1:3333/blog",
  ]);
});

test("normalizes URLs and paths by stripping trailing slashes while keeping root", () => {
  assert.equal(
    normalizePathname("https://langfuse.com/handbook/perks-and-pay"),
    "/handbook/perks-and-pay",
  );
  assert.equal(
    normalizePathname("https://langfuse.com/handbook/perks-and-pay/"),
    "/handbook/perks-and-pay",
  );
  assert.equal(
    normalizePathname("http://127.0.0.1:3333/handbook/perks-and-pay///"),
    "/handbook/perks-and-pay",
  );
  assert.equal(normalizePathname("https://langfuse.com/"), "/");
  assert.equal(normalizePathname("https://langfuse.com"), "/");
  assert.equal(normalizePathname("/docs/"), "/docs");
  assert.equal(normalizePathname("/"), "/");
});

test("parses valid removed-pages.txt entries with blank lines and comments", () => {
  const entries = parseRemovedPages(`
# Header comment

  # Indented comment
/handbook/perks-and-pay
  /docs/v2.0/old_page
/blog/2024-post
`);

  assert.deepEqual(entries, [
    "/handbook/perks-and-pay",
    "/docs/v2.0/old_page",
    "/blog/2024-post",
  ]);
});

test("rejects invalid entries in removed-pages.txt", () => {
  const invalidCases = [
    ["handbook/perks-and-pay", /must start with "\/"/],
    ["https://langfuse.com/handbook/perks-and-pay", /without a host/],
    ["http://langfuse.com/docs", /without a host/],
    ["//langfuse.com/docs", /without a host/],
    ["langfuse.com/docs", /must start with "\/"/],
    ["/handbook/perks-and-pay/", /trailing slash/],
    ["/", /trailing slash/],
    ["/handbook/*", /globs are not allowed/],
    ["/handbook/perks?foo=1", /query strings or fragments/],
    ["/handbook/perks#section", /query strings or fragments/],
    ["/handbook/perks # inline comment", /whitespace or inline comments/],
    ["/handbook//perks", /empty path segments/],
    ["/handbook\\perks", /forward slashes only/],
    ["/handbook/../docs", /"\." or "\.\." path segments/],
    ["/handbook/perks-and-pay\n/handbook/perks-and-pay", /duplicate of line 1/],
  ];

  for (const [content, expectedMessage] of invalidCases) {
    assert.throws(
      () => parseRemovedPages(content, "test-removed-pages.txt"),
      expectedMessage,
      `Expected failure for input: ${JSON.stringify(content)}`,
    );
  }
});

test("validates the committed lib/removed-pages.txt file", () => {
  const entries = loadRemovedPages(DEFAULT_REMOVED_PAGES_PATH);
  assert.ok(Array.isArray(entries));
});

test("passes when every sitemap URL is served locally", async () => {
  const removed = withTempRemovedPages("# empty\n");
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(
        sitemapXml(["https://langfuse.com/docs", "https://langfuse.com/blog"]),
      );
      return;
    }
    res.writeHead(200);
    res.end("ok");
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, true);
    assert.equal(result.urlsChecked, 2);
    assert.equal(result.failures.length, 0);
    assert.equal(result.allowedRemovals.length, 0);
    assert.equal(result.staleEntries.length, 0);
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("fails when a sitemap URL redirects to a 404", async () => {
  const removed = withTempRemovedPages("# empty\n");
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(sitemapXml(["https://langfuse.com/old-docs"]));
      return;
    }
    if (req.url === "/old-docs") {
      res.writeHead(301, { Location: "/deleted-page" });
      res.end();
      return;
    }
    res.writeHead(req.url === "/deleted-page" ? 404 : 200);
    res.end();
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, false);
    assert.equal(result.failures.length, 1);
    assert.equal(result.failures[0].statusCode, 404);
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("fails when a sitemap URL 404s on the local server", async () => {
  const removed = withTempRemovedPages("# empty\n");
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(
        sitemapXml([
          "https://langfuse.com/docs",
          "https://langfuse.com/deleted-page",
        ]),
      );
      return;
    }
    res.writeHead(req.url === "/deleted-page" ? 404 : 200);
    res.end();
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, false);
    assert.equal(result.failures.length, 1);
    assert.match(result.failures[0].url, /\/deleted-page$/);
    assert.equal(result.failures[0].statusCode, 404);
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("allows dead sitemap URLs listed in removed-pages.txt after trailing-slash normalization", async () => {
  const removed = withTempRemovedPages("/handbook/perks-and-pay\n");
  const livePages = new Set(["/docs"]);
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(
        sitemapXml([
          "https://langfuse.com/docs",
          "https://langfuse.com/handbook/perks-and-pay/",
        ]),
      );
      return;
    }
    res.writeHead(livePages.has(req.url) ? 200 : 404);
    res.end();
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, true);
    assert.equal(result.successes.length, 1);
    assert.equal(result.allowedRemovals.length, 1);
    assert.equal(result.allowedRemovals[0].pathname, "/handbook/perks-and-pay");
    assert.equal(result.failures.length, 0);
    assert.equal(result.staleEntries.length, 0);
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("matches removed-pages.txt entries by exact path only (no prefix matching)", async () => {
  const removed = withTempRemovedPages("/handbook\n");
  const livePages = new Set(["/docs"]);
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(
        sitemapXml([
          "https://langfuse.com/docs",
          "https://langfuse.com/handbook/perks-and-pay",
        ]),
      );
      return;
    }
    res.writeHead(livePages.has(req.url) ? 200 : 404);
    res.end();
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, false);
    assert.equal(result.allowedRemovals.length, 0);
    assert.equal(result.failures.length, 1);
    assert.equal(result.failures[0].pathname, "/handbook/perks-and-pay");
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("fails stale-entry check when a listed path resolves directly with 2xx", async () => {
  const removed = withTempRemovedPages("/handbook/restored\n");
  const livePages = new Set(["/docs", "/handbook/restored"]);
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(sitemapXml(["https://langfuse.com/docs"]));
      return;
    }
    res.writeHead(livePages.has(req.url) ? 200 : 404);
    res.end();
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, false);
    assert.equal(result.failures.length, 0);
    assert.equal(result.staleEntries.length, 1);
    assert.equal(result.staleEntries[0].path, "/handbook/restored");
    assert.equal(result.staleEntries[0].statusCode, 200);
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("fails stale-entry check when a listed path redirects to a 2xx route", async () => {
  const removed = withTempRemovedPages("/handbook/redirected\n");
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(sitemapXml(["https://langfuse.com/docs"]));
      return;
    }
    if (req.url === "/handbook/redirected") {
      res.writeHead(308, { Location: "/docs" });
      res.end();
      return;
    }
    res.writeHead(req.url === "/docs" ? 200 : 404);
    res.end();
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, false);
    assert.equal(result.failures.length, 0);
    assert.equal(result.staleEntries.length, 1);
    assert.equal(result.staleEntries[0].path, "/handbook/redirected");
    assert.equal(result.staleEntries[0].statusCode, 200);
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("treats entries no longer in the live sitemap as permanent tombstones when they still 404", async () => {
  const removed = withTempRemovedPages("/handbook/long-gone\n");
  const livePages = new Set(["/docs"]);
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(sitemapXml(["https://langfuse.com/docs"]));
      return;
    }
    res.writeHead(livePages.has(req.url) ? 200 : 404);
    res.end();
  });

  try {
    const result = await runSitemapCheck({
      sitemapUrl: `${baseUrl}/sitemap-0.xml`,
      baseUrl,
      removedPagesPath: removed.filePath,
      silent: true,
    });

    assert.equal(result.ok, true);
    assert.equal(result.failures.length, 0);
    assert.equal(result.allowedRemovals.length, 0);
    assert.equal(result.staleEntries.length, 0);
  } finally {
    server.close();
    removed.cleanup();
  }
});

test("CLI exits 0 for healthy/allowlisted sitemaps and 1 with actionable messages on dead, stale, or invalid entries", async () => {
  const removed = withTempRemovedPages("# empty\n");
  const sitemapPaths = ["/docs"];
  const livePages = new Set(["/docs"]);
  const { server, baseUrl } = await listen((req, res) => {
    if (req.url === "/sitemap-0.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(
        sitemapXml(sitemapPaths.map((page) => `https://langfuse.com${page}`)),
      );
      return;
    }
    res.writeHead(livePages.has(req.url) ? 200 : 404);
    res.end();
  });
  const env = {
    SITEMAP_URL: `${baseUrl}/sitemap-0.xml`,
    SITEMAP_CHECK_BASE: baseUrl,
    REMOVED_PAGES_PATH: removed.filePath,
  };

  try {
    const passing = await runCli(env);
    assert.equal(passing.code, 0, passing.stderr);
    assert.match(passing.stdout, /All sitemap URLs are working correctly/);

    sitemapPaths.push("/broken-after-delete");

    const failing = await runCli(env);
    assert.equal(failing.code, 1);
    assert.match(failing.stdout, /Sitemap check failed/);
    assert.match(failing.stdout, /broken-after-delete/);
    assert.match(failing.stdout, /lib\/removed-pages\.txt/);
    assert.match(failing.stdout, /lib\/redirects\.js/);

    fs.writeFileSync(removed.filePath, "/broken-after-delete\n", "utf8");
    const allowlisted = await runCli(env);
    assert.equal(allowlisted.code, 0, allowlisted.stderr);
    assert.match(allowlisted.stdout, /Allowed removals: 1/);
    assert.match(allowlisted.stdout, /broken-after-delete.*allowed removal/);

    livePages.add("/broken-after-delete");
    const stale = await runCli(env);
    assert.equal(stale.code, 1);
    assert.match(stale.stdout, /Stale removed-pages entries: 1/);
    assert.match(
      stale.stdout,
      /\/broken-after-delete.*remove this entry from lib\/removed-pages\.txt/,
    );

    fs.writeFileSync(removed.filePath, "/invalid-trailing-slash/\n", "utf8");
    const invalid = await runCli(env);
    assert.equal(invalid.code, 1);
    assert.match(invalid.stderr, /must not have a trailing slash/);
  } finally {
    server.close();
    removed.cleanup();
  }
});
