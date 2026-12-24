const assert = require("node:assert/strict");
const test = require("node:test");
const { isExcludedContributor } = require("./config");
const {
  mergeContributors,
  resolveContributor,
} = require("./generate-contributors");

test("caches a successful response without a linked GitHub username", async (t) => {
  const originalFetch = global.fetch;
  let requestCount = 0;

  global.fetch = async () => {
    requestCount += 1;
    return {
      ok: true,
      json: async () => ({ author: null }),
    };
  };
  t.after(() => {
    global.fetch = originalFetch;
  });

  assert.equal(await resolveContributor("unlinked@example.com", "first"), null);
  assert.equal(
    await resolveContributor("unlinked@example.com", "second"),
    null,
  );
  assert.equal(requestCount, 1);
});

test("resolves both GitHub noreply email formats without an API request", async (t) => {
  const originalFetch = global.fetch;
  global.fetch = async () => {
    throw new Error("GitHub should not be called");
  };
  t.after(() => {
    global.fetch = originalFetch;
  });

  assert.equal(
    await resolveContributor(
      "2834609+marcklingen@users.noreply.github.com",
      "unused",
    ),
    "marcklingen",
  );
  assert.equal(
    await resolveContributor("DABH@users.noreply.github.com", "unused"),
    "DABH",
  );
});

test("fails when GitHub returns a non-success response", async (t) => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: false,
    status: 403,
    statusText: "Forbidden",
  });
  t.after(() => {
    global.fetch = originalFetch;
  });

  await assert.rejects(
    resolveContributor("rate-limited@example.com", "rate-limited"),
    /403 Forbidden/,
  );
});

test("returns null for GitHub API authors with type Bot", async (t) => {
  const originalFetch = global.fetch;
  let requestCount = 0;

  global.fetch = async () => {
    requestCount += 1;
    return {
      ok: true,
      json: async () => ({
        author: { login: "custom-automation", type: "Bot" },
      }),
    };
  };
  t.after(() => {
    global.fetch = originalFetch;
  });

  assert.equal(await resolveContributor("bot@example.com", "bot-sha-1"), null);
  assert.equal(await resolveContributor("bot@example.com", "bot-sha-2"), null);
  assert.equal(requestCount, 1);
});

test("excludes GitHub App [bot] accounts and configured bot usernames", () => {
  assert.equal(isExcludedContributor("cursor[bot]"), true);
  assert.equal(isExcludedContributor("dependabot[bot]"), true);
  assert.equal(isExcludedContributor("Renovate[BOT]"), true);
  assert.equal(isExcludedContributor("Copilot"), true);
  assert.equal(isExcludedContributor("copilot"), true);
  assert.equal(isExcludedContributor("dergeraetbot"), true);
  assert.equal(isExcludedContributor("cursoragent"), true);
  assert.equal(isExcludedContributor("Lotte-Verheyden"), false);
  assert.equal(isExcludedContributor("LysanderKie"), false);
});

test("mergeContributors strips excluded and bot entries from existing snapshot", () => {
  const merged = mergeContributors(
    {
      "/docs/topics": ["LysanderKie", "Lotte-Verheyden"],
    },
    {
      "/docs/topics": [
        "LysanderKie",
        "cursor[bot]",
        "Lotte-Verheyden",
        "marcklingen",
      ],
      "/docs/legacy": ["dergeraetbot", "hande-k", "Copilot"],
      "/docs/bot-only": ["cursor[bot]"],
    },
  );

  assert.deepEqual(merged, {
    "/docs/legacy": ["hande-k"],
    "/docs/topics": ["LysanderKie", "Lotte-Verheyden", "marcklingen"],
  });
});
