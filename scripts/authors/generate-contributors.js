#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { CONFIG, isExcludedContributor } = require("./config");

// Single cache for all GitHub API responses
const cache = new Map();
// Cache for email to GitHub username mapping
const emailToUsernameCache = new Map();

// GitHub API helper
async function fetchFromGitHub(endpoint) {
  if (cache.has(endpoint)) return cache.get(endpoint);

  const headers = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "langfuse-docs-contributor-generator",
  };

  if (process.env.GITHUB_ACCESS_TOKEN) {
    headers["Authorization"] = `token ${process.env.GITHUB_ACCESS_TOKEN}`;
  }

  let response;
  try {
    response = await fetch(`${CONFIG.github.apiBase}${endpoint}`, { headers });
  } catch (error) {
    throw new Error(
      `GitHub API request failed for ${endpoint}: ${error.message}`,
    );
  }

  if (!response.ok) {
    throw new Error(
      `GitHub API request failed for ${endpoint}: ${response.status} ${response.statusText}`,
    );
  }

  const data = await response.json();
  cache.set(endpoint, data);
  return data;
}

// Contributor resolution helpers
const extractGitHubUsernameFromEmail = (email) => {
  const match = email.match(/^(?:\d+\+)?([^@]+)@users\.noreply\.github\.com$/);
  return match ? match[1] : null;
};

const extractGitHubAuthor = (commitData) => {
  if (!commitData?.author || commitData.author.type === "Bot") {
    return null;
  }
  return commitData.author.login || null;
};

const resolveContributor = async (email, commitSha) => {
  // Try GitHub noreply email pattern first (fast)
  const usernameFromEmail = extractGitHubUsernameFromEmail(email);
  if (usernameFromEmail) {
    return usernameFromEmail;
  }

  // Check if we have cached the GitHub username for this email
  if (emailToUsernameCache.has(email)) {
    return emailToUsernameCache.get(email);
  }

  // Use GitHub API to get the actual GitHub username
  const commitData = await fetchFromGitHub(
    `/repos/${CONFIG.github.repo}/commits/${commitSha}`,
  );
  const githubUsername = extractGitHubAuthor(commitData);

  // Cache the result for this email
  emailToUsernameCache.set(email, githubUsername);

  if (githubUsername) return githubUsername;

  return null;
};

// Batch processing helper
async function processBatch(items, processor) {
  const results = [];
  for (let i = 0; i < items.length; i += CONFIG.github.batchSize) {
    const batch = items.slice(i, i + CONFIG.github.batchSize);
    const batchResults = await Promise.all(batch.map(processor));
    results.push(...batchResults.filter(Boolean));

    if (i + CONFIG.github.batchSize < items.length) {
      await new Promise((resolve) =>
        setTimeout(resolve, CONFIG.github.batchDelay),
      );
    }
  }
  return results;
}

// Main contributor analysis
async function analyzeContributors() {
  console.log("🔍 Analyzing contributors...");
  const startTime = Date.now();

  // Get git history (include all gitPaths per section for pre/post-migration coverage)
  const gitPaths = CONFIG.sections
    .flatMap((section) => section.gitPaths ?? [section.gitPath])
    .join(" ");
  const gitOutput = execSync(
    `git log --pretty=format:"%H|%ae|%ad" --date=iso --no-merges --name-only -- ${gitPaths}`,
    { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] },
  );

  if (!gitOutput.trim()) return {};

  // Parse git output
  const commits = [];
  const emailsNeedingAPI = new Set();
  let currentCommit = null;

  for (const line of gitOutput.trim().split("\n")) {
    if (line.includes("|")) {
      const [hash, email, dateStr] = line.split("|");
      currentCommit = {
        hash: hash.trim(),
        email: email.trim(),
        date: new Date(dateStr.trim()),
      };

      // Check if we need GitHub API for this email
      const usernameFromEmail = extractGitHubUsernameFromEmail(
        currentCommit.email,
      );

      if (
        !usernameFromEmail &&
        !emailToUsernameCache.has(currentCommit.email)
      ) {
        emailsNeedingAPI.add(currentCommit.email);
      }
    } else if (
      line.trim() &&
      currentCommit &&
      CONFIG.sections.some((section) =>
        (section.gitPaths ?? [section.gitPath]).some((gp) =>
          line.startsWith(gp),
        ),
      ) &&
      !line.includes("_meta.")
    ) {
      commits.push({
        ...currentCommit,
        filePath: line.trim(),
      });
    }
  }

  console.log(
    `📊 Processing ${commits.length} file-commit pairs from ${new Set(commits.map((c) => c.hash)).size} commits`,
  );

  // Batch fetch GitHub data for unique emails that need it
  if (emailsNeedingAPI.size > 0) {
    console.log(
      `🚀 Fetching GitHub data for ${emailsNeedingAPI.size} unique emails...`,
    );
    const fetchStart = Date.now();

    // Get a sample commit SHA for each email to make the API call
    const emailToCommitSha = new Map();
    for (const commit of commits) {
      if (
        emailsNeedingAPI.has(commit.email) &&
        !emailToCommitSha.has(commit.email)
      ) {
        emailToCommitSha.set(commit.email, commit.hash);
      }
    }

    await processBatch(Array.from(emailsNeedingAPI), async (email) => {
      const commitSha = emailToCommitSha.get(email);
      if (commitSha) {
        const commitData = await fetchFromGitHub(
          `/repos/${CONFIG.github.repo}/commits/${commitSha}`,
        );
        const githubUsername = extractGitHubAuthor(commitData);
        emailToUsernameCache.set(email, githubUsername);
      }
    });

    console.log(
      `✅ GitHub API completed in ${((Date.now() - fetchStart) / 1000).toFixed(2)}s`,
    );
    console.log(
      `📦 Cached ${emailToUsernameCache.size} email-to-username mappings`,
    );
  }

  // Process all commits
  const fileContributors = {};

  for (const commit of commits) {
    // Find matching section + the specific gitPath that matched
    let section = null;
    let matchedGitPath = null;
    for (const s of CONFIG.sections) {
      const paths = s.gitPaths ?? [s.gitPath];
      const match = paths.find((gp) => commit.filePath.startsWith(gp));
      if (match) {
        section = s;
        matchedGitPath = match;
        break;
      }
    }
    if (!section) continue; // Skip if path doesn't match any configured section

    // Convert file path to URL path (strip whichever gitPath prefix matched)
    const urlPath = `${section.urlPrefix}/${commit.filePath.replace(matchedGitPath, "").replace(/\.(mdx?|tsx?)$/, "")}`;

    const contributor = await resolveContributor(commit.email, commit.hash);

    if (contributor && !isExcludedContributor(contributor)) {
      if (!fileContributors[urlPath]) fileContributors[urlPath] = {};

      // Keep most recent contribution date
      if (
        !fileContributors[urlPath][contributor] ||
        commit.date > fileContributors[urlPath][contributor]
      ) {
        fileContributors[urlPath][contributor] = commit.date;
      }
    }
  }

  // Convert to sorted arrays and filter current pages
  const currentPages = new Set();

  const findPages = (dir, basePath = "", sectionPrefix = "/docs") => {
    if (!fs.existsSync(dir)) return; // Skip if directory doesn't exist

    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      if (item.isDirectory() && !item.name.startsWith(".")) {
        findPages(
          path.join(dir, item.name),
          path.join(basePath, item.name),
          sectionPrefix,
        );
      } else if (
        item.isFile() &&
        /\.(mdx?|md)$/.test(item.name) &&
        !item.name.includes("_meta.")
      ) {
        const urlPath = `${sectionPrefix}/${path
          .join(basePath, item.name)
          .replace(/\.(mdx?|md)$/, "")
          .replace(/\\/g, "/")}`;
        currentPages.add(urlPath);
      }
    }
  };

  // Scan all configured sections for current pages
  CONFIG.sections.forEach((section) => {
    findPages(section.dirPath, "", section.urlPrefix);
  });

  const result = {};
  for (const [urlPath, contributorDates] of Object.entries(fileContributors)) {
    if (currentPages.has(urlPath)) {
      result[urlPath] = Object.keys(contributorDates).sort(
        (a, b) => contributorDates[b] - contributorDates[a],
      );
    }
  }

  console.log(
    `🔍 Generated ${Object.keys(result).length} pages with ${[...new Set(Object.values(result).flat())].length} unique contributors`,
  );
  console.log(
    `⚡ Completed in ${((Date.now() - startTime) / 1000).toFixed(2)}s`,
  );

  return result;
}

function mergeContributors(sorted, existing) {
  const result = { ...sorted };

  for (const [urlPath, existingContributors] of Object.entries(existing)) {
    if (!Array.isArray(existingContributors)) continue;
    const filteredExisting = existingContributors.filter(
      (contributor) => !isExcludedContributor(contributor),
    );
    if (!result[urlPath]) {
      if (filteredExisting.length > 0) {
        result[urlPath] = filteredExisting;
      }
    } else {
      const merged = new Set(result[urlPath]);
      for (const contributor of filteredExisting) merged.add(contributor);
      result[urlPath] = [...merged];
    }
  }

  return Object.keys(result)
    .sort()
    .reduce((acc, key) => ({ ...acc, [key]: result[key] }), {});
}

// Main execution
async function main() {
  try {
    const contributors = await analyzeContributors();

    // Sort and write output
    const sorted = Object.keys(contributors)
      .sort()
      .reduce((acc, key) => ({ ...acc, [key]: contributors[key] }), {});

    // Merge with existing file so shallow clones (Vercel default) or
    // rate-limited runs don't lose previously discovered contributors.
    if (fs.existsSync(CONFIG.contributors)) {
      const existing = JSON.parse(fs.readFileSync(CONFIG.contributors, "utf8"));
      const merged = mergeContributors(sorted, existing);

      fs.writeFileSync(CONFIG.contributors, JSON.stringify(merged, null, 2));
      console.log(
        `✅ Merged contributors.json (${Object.keys(merged).length} pages)`,
      );
    } else {
      fs.writeFileSync(CONFIG.contributors, JSON.stringify(sorted, null, 2));
      console.log("✅ Generated contributors.json");
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { analyzeContributors, mergeContributors, resolveContributor };
