const path = require("path");

// Shared configuration for all author/contributor scripts
const CONFIG = {
  // Output files
  contributors: path.join(__dirname, "../../data/generated/contributors.json"),
  authors: path.join(__dirname, "../../data/authors.json"),

  // Documentation sections to analyze for contributor data
  // Each section is a top-level directory under content/ (App Router)
  sections: [
    "docs",
    "self-hosting",
    "security",
    "guides",
    "integrations",
    "faq",
    "handbook",
    "academy",
    "resources",
    "compare",
  ].map((section) => ({
    name: section.replace("-", ""),
    dirPath: path.join(__dirname, `../../content/${section}`),
    // Include both new (content/) and old (pages/) paths so the full
    // git history before the Nextra→Fumadocs migration is captured.
    gitPaths: [`content/${section}/`, `pages/${section}/`],
    urlPrefix: `/${section}`,
  })),

  // GitHub API settings
  github: {
    repo: "langfuse/langfuse-docs",
    apiBase: "https://api.github.com",
    batchSize: 10,
    batchDelay: 100,
  },

  // Contributors to exclude from the widget (non-[bot] bots and opted-out accounts)
  excludedContributors: [
    "cursoragent",
    "ArkuVonSymfon",
    "tomaszantas",
    "Copilot",
    "dergeraetbot",
  ],
};

const BOT_USERNAME_PATTERN = /\[bot\]$/i;
const EXCLUDED_CONTRIBUTOR_SET = new Set(
  CONFIG.excludedContributors.map((username) => username.toLowerCase()),
);

function isExcludedContributor(username) {
  return (
    typeof username === "string" &&
    (BOT_USERNAME_PATTERN.test(username) ||
      EXCLUDED_CONTRIBUTOR_SET.has(username.toLowerCase()))
  );
}

module.exports = { CONFIG, isExcludedContributor };
