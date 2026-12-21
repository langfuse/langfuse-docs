#!/usr/bin/env node

// Downloads the Langfuse Agent Skills (github.com/langfuse/skills) and writes
// their files to data/generated/langfuse-skills.json, which the Docs MCP
// server (lib/mcp-handler.ts) serves through the MCP Skills extension. Runs
// before `pnpm build`, so each deployment serves the skills as of its build,
// and with --optional after `pnpm install`.

import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const REPO_SLUG = "langfuse/skills";
// codeload serves the public archive without counting against the REST API
// rate limit, so builds do not depend on a GitHub token's hourly quota.
const TARBALL_URL = `https://codeload.github.com/${REPO_SLUG}/tar.gz/refs/heads/main`;
const OUTPUT_PATH = path.join(
  process.cwd(),
  "data",
  "generated",
  "langfuse-skills.json",
);
const MAX_FETCH_ATTEMPTS = 5;

async function downloadTarball() {
  let lastError;
  for (let attempt = 1; attempt <= MAX_FETCH_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(TARBALL_URL, {
        headers: { "User-Agent": "langfuse-docs-skills-sync" },
      });
      if (response.ok) return Buffer.from(await response.arrayBuffer());
      lastError = new Error(
        `Failed to download ${TARBALL_URL}: ${response.status} ${response.statusText}`,
      );
    } catch (error) {
      lastError = error;
    }
    if (attempt < MAX_FETCH_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** attempt));
    }
  }
  throw lastError;
}

// Maps each file below skills/ to its text, keyed by its path relative to
// skills/ (e.g. "langfuse/SKILL.md").
async function readSkillFiles(skillsDir) {
  const entries = await fs.readdir(skillsDir, {
    recursive: true,
    withFileTypes: true,
  });
  const files = {};
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const filePath = path.join(entry.parentPath, entry.name);
    const key = path.relative(skillsDir, filePath).split(path.sep).join("/");
    files[key] = await fs.readFile(filePath, "utf8");
  }
  return Object.fromEntries(
    Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

async function syncSkills() {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "langfuse-skills-"));
  try {
    const archivePath = path.join(tempDir, "repo.tar.gz");
    await fs.writeFile(archivePath, await downloadTarball());
    await execFileAsync("tar", [
      "-xzf",
      archivePath,
      "-C",
      tempDir,
      "--strip-components=1",
    ]);
    const files = await readSkillFiles(path.join(tempDir, "skills"));
    if (!Object.keys(files).some((key) => key.endsWith("/SKILL.md"))) {
      throw new Error(`No skills found in ${REPO_SLUG}`);
    }
    return files;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

async function writeOutput(files) {
  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(files, null, 2)}\n`);
}

try {
  const files = await syncSkills();
  await writeOutput(files);
  console.log(
    `Synced ${Object.keys(files).length} Langfuse skill files from ${REPO_SLUG}.`,
  );
} catch (error) {
  // --optional (used by postinstall) keeps installs working offline: it keeps
  // the last synced skills, or serves none.
  if (!process.argv.includes("--optional")) throw error;
  console.warn(`Skipping Langfuse skills sync: ${error.message}`);
  await fs.access(OUTPUT_PATH).catch(() => writeOutput({}));
}
