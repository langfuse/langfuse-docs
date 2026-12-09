#!/usr/bin/env node
// Fails on raw <iframe> tags in .mdx/.tsx files that load from a third-party
// host. Third-party embeds must go through ConsentEmbed so they only load with
// functional-cookie consent. See components/analytics/README.md#embeds.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const EXCLUDED_PREFIXES = ["components/consent/"];
const EXCLUDED_FILES = new Set(["components/ContactForm.tsx"]);

export function isAllowedIframeHost(hostname) {
  return (
    hostname === "langfuse.com" ||
    hostname.endsWith(".langfuse.com") ||
    hostname === "www.youtube-nocookie.com"
  );
}

// Blanks out fenced code blocks and inline code in Markdown so documented
// snippets are not flagged. Newlines are kept so line numbers stay correct.
function stripMarkdownCode(source) {
  const blank = (text) => text.replace(/[^\n]/g, " ");
  return source
    .replace(/^( {0,3})(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[^\n]*$/gm, blank)
    .replace(/`[^`\n]+`/g, blank);
}

// Returns the text of the tag starting at `start`, up to its closing `>`,
// skipping `>` inside quotes and JSX expressions.
function readTag(source, start) {
  let quote = null;
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
    } else if (ch === ">" && depth <= 0) {
      return source.slice(start, i + 1);
    }
  }
  return source.slice(start);
}

const SRC_PATTERN =
  /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)\s*\}|(\{[^}]*\}))/;

// Resolves the iframe's host from its src. Returns null when the src is not a
// literal (or a template literal with a literal origin), since the host then
// cannot be checked.
function iframeHost(tag) {
  const match = tag.match(SRC_PATTERN);
  if (!match) return { src: null, hostname: null };
  const [, dq, sq, jsDq, jsSq, template, expression] = match;
  if (expression) return { src: expression, hostname: null };
  let src = dq ?? sq ?? jsDq ?? jsSq ?? template;
  if (template !== undefined) {
    const dynamicAt = template.indexOf("${");
    if (dynamicAt !== -1) src = template.slice(0, dynamicAt);
  }
  if (src.startsWith("/") && !src.startsWith("//"))
    return { src, hostname: "langfuse.com" };
  try {
    return {
      src,
      hostname: new URL(src.startsWith("//") ? `https:${src}` : src).hostname,
    };
  } catch {
    return { src, hostname: null };
  }
}

export function findThirdPartyIframes(source, { markdown = false } = {}) {
  const text = markdown ? stripMarkdownCode(source) : source;
  const violations = [];
  for (const match of text.matchAll(/<iframe\b/gi)) {
    const tag = readTag(text, match.index);
    const { src, hostname } = iframeHost(tag);
    if (hostname && isAllowedIframeHost(hostname)) continue;
    violations.push({
      line: text.slice(0, match.index).split("\n").length,
      src,
      hostname,
    });
  }
  return violations;
}

export function isCheckedFile(file) {
  return (
    /\.(mdx|tsx)$/.test(file) &&
    !EXCLUDED_FILES.has(file) &&
    !EXCLUDED_PREFIXES.some((prefix) => file.startsWith(prefix))
  );
}

function main() {
  const files = execFileSync("git", ["ls-files", "*.mdx", "*.tsx"], {
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean)
    .filter(isCheckedFile);

  const failures = [];
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    for (const violation of findThirdPartyIframes(source, {
      markdown: file.endsWith(".mdx"),
    })) {
      failures.push({ file, ...violation });
    }
  }

  if (failures.length === 0) {
    console.log(
      `No third-party <iframe> outside ConsentEmbed in ${files.length} files.`,
    );
    return;
  }

  for (const { file, line, src, hostname } of failures) {
    const what = hostname
      ? `loads from ${hostname}`
      : `has a src whose host cannot be checked (${src ?? "missing"})`;
    console.error(`${file}:${line}: <iframe> ${what}.`);
  }
  console.error(
    "\nThird-party embeds must use ConsentEmbed (components/consent/ConsentEmbed.tsx), which only loads them with functional-cookie consent; for Google Docs, Slides, and Sheets use <GoogleEmbed>. Only langfuse.com and www.youtube-nocookie.com iframes may be raw. See components/analytics/README.md#embeds.",
  );
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
