"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Download, ExternalLink, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface TraceParticipant {
  login: string;
  avatarUrl: string;
  prs: number;
  issues: number;
  discussions: number;
  repos: string[];
  isTeam: boolean;
}

export interface TraceHighlightPr {
  title: string;
  url: string;
  repo: string;
  number: number;
}

export interface TraceContributorExtra {
  name?: string;
  rank?: number;
  percentileLabel?: string;
  highlightPr?: TraceHighlightPr | null;
}

export interface ContributorBadge {
  title: string;
  tagline: string;
}

type CardThemeMode = "dark" | "light";

type SpanKind = "trace" | "generation" | "tool" | "span" | "event" | "eval";

interface TraceSpanRow {
  id: string;
  kind: SpanKind;
  kindLabel: string;
  name: string;
  detail: string;
  valueLabel: string;
  depth: 0 | 1 | 2;
  startPct: number;
  widthPct: number;
  isLastAtDepth?: boolean;
}

interface Palette {
  bg: string;
  surface1: string;
  surface2: string;
  border: string;
  borderCta: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  blue: string;
  pink: string;
  orange: string;
  green: string;
  violet: string;
  accent: string;
  gridLine: string;
}

const PALETTES: Record<CardThemeMode, Palette> = {
  dark: {
    bg: "#171714",
    surface1: "#1e1e1b",
    surface2: "#252522",
    border: "#2c2c29",
    borderCta: "#b8b6a0",
    textPrimary: "#e8e8e4",
    textSecondary: "#b4b4ae",
    textTertiary: "#7a7a74",
    blue: "#6ab8cc",
    pink: "#e86b9a",
    orange: "#e8935a",
    green: "#7bc660",
    violet: "#b3abef",
    accent: "#fbff81",
    gridLine: "rgba(232, 232, 228, 0.08)",
  },
  light: {
    bg: "#f6f6f3",
    surface1: "#edede8",
    surface2: "#e5e5e1",
    border: "#cfcfc9",
    borderCta: "#404039",
    textPrimary: "#222220",
    textSecondary: "#3d3d38",
    textTertiary: "#6b6b66",
    blue: "#438aa5",
    pink: "#d05376",
    orange: "#c17e2e",
    green: "#538a2e",
    violet: "#6c5ce7",
    accent: "#222220",
    gridLine: "rgba(34, 34, 32, 0.09)",
  },
};

const SCOPED_THEME_VARS: Record<CardThemeMode, CSSProperties> = {
  dark: {
    "--surface-bg": PALETTES.dark.bg,
    "--surface-1": PALETTES.dark.surface1,
    "--surface-2": PALETTES.dark.surface2,
    "--line-structure": PALETTES.dark.border,
    "--line-cta": PALETTES.dark.borderCta,
    "--text-primary": PALETTES.dark.textPrimary,
    "--text-secondary": PALETTES.dark.textSecondary,
    "--text-tertiary": PALETTES.dark.textTertiary,
    "--text-code-blue": PALETTES.dark.blue,
    "--text-code-pink": PALETTES.dark.pink,
    "--text-code-orange": PALETTES.dark.orange,
    "--callout-success": PALETTES.dark.green,
    "--callout-info": PALETTES.dark.violet,
    "--color-surface-bg": PALETTES.dark.bg,
    "--color-surface-1": PALETTES.dark.surface1,
    "--color-surface-2": PALETTES.dark.surface2,
    "--color-line-structure": PALETTES.dark.border,
    "--color-line-cta": PALETTES.dark.borderCta,
    "--color-text-primary": PALETTES.dark.textPrimary,
    "--color-text-secondary": PALETTES.dark.textSecondary,
    "--color-text-tertiary": PALETTES.dark.textTertiary,
    "--color-text-code-blue": PALETTES.dark.blue,
    "--color-text-code-pink": PALETTES.dark.pink,
    "--color-text-code-orange": PALETTES.dark.orange,
  } as CSSProperties,
  light: {
    "--surface-bg": PALETTES.light.bg,
    "--surface-1": PALETTES.light.surface1,
    "--surface-2": PALETTES.light.surface2,
    "--line-structure": PALETTES.light.border,
    "--line-cta": PALETTES.light.borderCta,
    "--text-primary": PALETTES.light.textPrimary,
    "--text-secondary": PALETTES.light.textSecondary,
    "--text-tertiary": PALETTES.light.textTertiary,
    "--text-code-blue": PALETTES.light.blue,
    "--text-code-pink": PALETTES.light.pink,
    "--text-code-orange": PALETTES.light.orange,
    "--callout-success": PALETTES.light.green,
    "--callout-info": PALETTES.light.violet,
    "--color-surface-bg": PALETTES.light.bg,
    "--color-surface-1": PALETTES.light.surface1,
    "--color-surface-2": PALETTES.light.surface2,
    "--color-line-structure": PALETTES.light.border,
    "--color-line-cta": PALETTES.light.borderCta,
    "--color-text-primary": PALETTES.light.textPrimary,
    "--color-text-secondary": PALETTES.light.textSecondary,
    "--color-text-tertiary": PALETTES.light.textTertiary,
    "--color-text-code-blue": PALETTES.light.blue,
    "--color-text-code-pink": PALETTES.light.pink,
    "--color-text-code-orange": PALETTES.light.orange,
  } as CSSProperties,
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getTraceId(login: string): string {
  const hex = hashString(`langfuse-wrapped-2026:${login.toLowerCase()}`)
    .toString(16)
    .padStart(8, "0");
  return `tr_2026_${hex}`;
}

function spanAccent(kind: SpanKind, palette: Palette): string {
  switch (kind) {
    case "trace":
      return palette.textPrimary;
    case "generation":
      return palette.blue;
    case "tool":
      return palette.orange;
    case "span":
      return palette.pink;
    case "event":
      return palette.violet;
    case "eval":
      return palette.green;
  }
}

function buildTraceSpans(
  p: TraceParticipant,
  badge: ContributorBadge,
  extra?: TraceContributorExtra,
): TraceSpanRow[] {
  const seed = hashString(p.login.toLowerCase());
  const total = Math.max(p.prs + p.issues + p.discussions, 1);
  const repoList = p.repos.length > 0 ? p.repos : ["langfuse"];
  const rows: TraceSpanRow[] = [];

  rows.push({
    id: "root",
    kind: "trace",
    kindLabel: "TRACE",
    name: "langfuse.oss.2026",
    detail: `Root trace for @${p.login} across ${repoList.length} ${repoList.length === 1 ? "repository" : "repositories"}`,
    valueLabel: `${total} ${total === 1 ? "event" : "events"}`,
    depth: 0,
    startPct: 0,
    widthPct: 100,
  });

  if (p.prs > 0) {
    const share = Math.max(22, Math.min(82, Math.round((p.prs / total) * 82)));
    const start = Math.min(8, seed % 7);
    rows.push({
      id: "prs",
      kind: "generation",
      kindLabel: "GEN",
      name: "pull_requests.merged",
      detail: `${p.prs} merged ${p.prs === 1 ? "pull request" : "pull requests"} shipped to Langfuse in 2026`,
      valueLabel: `${p.prs} merged`,
      depth: 1,
      startPct: start,
      widthPct: Math.min(96 - start, share),
    });

    if (extra?.highlightPr) {
      const prStart = Math.min(60, start + 14 + ((seed >>> 3) % 24));
      rows.push({
        id: "highlight-pr",
        kind: "event",
        kindLabel: "PR",
        name: `${extra.highlightPr.repo}#${extra.highlightPr.number}: ${extra.highlightPr.title}`,
        detail: `Highlight PR: ${extra.highlightPr.repo}#${extra.highlightPr.number} (${extra.highlightPr.title})`,
        valueLabel: "highlight",
        depth: 2,
        startPct: prStart,
        widthPct: 24,
        isLastAtDepth: true,
      });
    }
  }

  // Reserve room so the trace stays crisp (5 to 7 rows total)
  const fixedRowsCount =
    1 +
    (p.prs > 0 ? 1 : 0) +
    (extra?.highlightPr && p.prs > 0 ? 1 : 0) +
    (p.issues > 0 ? 1 : 0) +
    (p.discussions > 0 ? 1 : 0) +
    1;
  const maxRepoRows = Math.max(1, Math.min(3, 7 - fixedRowsCount));
  const shownRepos = repoList.slice(0, maxRepoRows);
  const remainingRepos = repoList.length - shownRepos.length;

  shownRepos.forEach((repo, i) => {
    const repoHash = hashString(`${p.login}:${repo}`);
    const slotStart =
      8 +
      Math.round((i / Math.max(shownRepos.length, 1)) * 52) +
      (repoHash % 9);
    const width = 20 + (repoHash % 22);
    const labelSuffix =
      i === shownRepos.length - 1 && remainingRepos > 0
        ? ` (+${remainingRepos})`
        : "";

    rows.push({
      id: `repo-${repo}`,
      kind: "tool",
      kindLabel: "REPO",
      name: `repo.${repo}${labelSuffix}`,
      detail:
        remainingRepos > 0 && i === shownRepos.length - 1
          ? `Active repositories: ${repoList.join(", ")}`
          : `Contributed to langfuse/${repo} in 2026`,
      valueLabel: "active",
      depth: 1,
      startPct: Math.min(72, slotStart),
      widthPct: Math.min(96 - Math.min(72, slotStart), width),
    });
  });

  if (p.issues > 0) {
    const share = Math.max(
      18,
      Math.min(68, Math.round((p.issues / total) * 76)),
    );
    const start = 18 + ((seed >>> 5) % 28);
    rows.push({
      id: "issues",
      kind: "span",
      kindLabel: "SPAN",
      name: "issues.opened",
      detail: `${p.issues} GitHub ${p.issues === 1 ? "issue" : "issues"} filed to report bugs or shape features`,
      valueLabel: `${p.issues} opened`,
      depth: 1,
      startPct: Math.min(70, start),
      widthPct: Math.min(96 - Math.min(70, start), share),
    });
  }

  if (p.discussions > 0) {
    const share = Math.max(
      16,
      Math.min(62, Math.round((p.discussions / total) * 72)),
    );
    const start = 26 + ((seed >>> 7) % 32);
    rows.push({
      id: "discussions",
      kind: "event",
      kindLabel: "EVENT",
      name: "discussions.participated",
      detail: `${p.discussions} GitHub ${p.discussions === 1 ? "discussion" : "discussions"} with the Langfuse community`,
      valueLabel: `${p.discussions} ${p.discussions === 1 ? "thread" : "threads"}`,
      depth: 1,
      startPct: Math.min(74, start),
      widthPct: Math.min(96 - Math.min(74, start), share),
    });
  }

  rows.push({
    id: "eval",
    kind: "eval",
    kindLabel: "SCORE",
    name: `eval.${badge.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    detail: `${badge.title}: ${badge.tagline}`,
    valueLabel: "1.00 OK",
    depth: 1,
    startPct: 82,
    widthPct: 18,
    isLastAtDepth: true,
  });

  return rows;
}

function loadImageWithTimeout(
  url: string,
  timeoutMs = 2500,
): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}...`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

async function downloadTraceCardPng(
  p: TraceParticipant,
  badge: ContributorBadge,
  spans: TraceSpanRow[],
  theme: CardThemeMode,
  extra?: TraceContributorExtra,
) {
  const W = 1200;
  const H = 630;
  const DPR = 2;

  const canvas = document.createElement("canvas");
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.scale(DPR, DPR);
  const pal = PALETTES[theme];
  const traceId = getTraceId(p.login);
  const avatarImg = await loadImageWithTimeout(p.avatarUrl);

  const fontSans =
    'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const fontMono =
    '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  // Outer canvas background with subtle dot grid
  ctx.fillStyle = pal.surface1;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = pal.gridLine;
  for (let gx = 20; gx < W; gx += 24) {
    for (let gy = 20; gy < H; gy += 24) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  // Main Trace Window Frame
  const frameX = 32;
  const frameY = 28;
  const frameW = W - 64;
  const frameH = H - 56;

  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 6);
  ctx.fillStyle = pal.bg;
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top Chrome Bar
  const chromeH = 44;
  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, chromeH, 6);
  ctx.fillStyle = pal.surface1;
  ctx.fill();
  ctx.fillRect(frameX, frameY + chromeH - 6, frameW, 6);
  ctx.restore();

  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(frameX, frameY + chromeH);
  ctx.lineTo(frameX + frameW, frameY + chromeH);
  ctx.stroke();

  // Status dot + TRACE badge + Trace ID
  const dotX = frameX + 20;
  const chromeMidY = frameY + chromeH / 2;
  ctx.beginPath();
  ctx.arc(dotX, chromeMidY, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = pal.green;
  ctx.fill();

  drawRoundedRect(ctx, dotX + 12, chromeMidY - 10, 52, 20, 3);
  ctx.fillStyle = pal.surface2;
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.stroke();
  ctx.fillStyle = pal.textPrimary;
  ctx.font = `600 11px ${fontMono}`;
  ctx.textBaseline = "middle";
  ctx.fillText("TRACE", dotX + 21, chromeMidY + 0.5);

  ctx.fillStyle = pal.textSecondary;
  ctx.font = `500 13px ${fontMono}`;
  ctx.fillText(traceId, dotX + 76, chromeMidY + 0.5);

  ctx.fillStyle = pal.textTertiary;
  ctx.font = `400 12px ${fontMono}`;
  ctx.fillText("env: oss-2026", dotX + 226, chromeMidY + 0.5);

  // Right chrome label
  ctx.textAlign = "right";
  ctx.fillStyle = pal.textPrimary;
  ctx.font = `600 13px ${fontSans}`;
  ctx.fillText("Langfuse Wrapped 2026", frameX + frameW - 20, chromeMidY + 0.5);
  ctx.textAlign = "left";

  // Contributor Identity Band
  const headerY = frameY + chromeH;
  const headerH = 104;
  ctx.strokeStyle = pal.border;
  ctx.beginPath();
  ctx.moveTo(frameX, headerY + headerH);
  ctx.lineTo(frameX + frameW, headerY + headerH);
  ctx.stroke();

  // Avatar circle
  const avX = frameX + 24;
  const avY = headerY + 20;
  const avSize = 64;
  const avCx = avX + avSize / 2;
  const avCy = avY + avSize / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(avCx, avCy, avSize / 2, 0, Math.PI * 2);
  ctx.clip();
  if (avatarImg) {
    ctx.drawImage(avatarImg, avX, avY, avSize, avSize);
  } else {
    ctx.fillStyle = pal.surface2;
    ctx.fillRect(avX, avY, avSize, avSize);
    ctx.fillStyle = pal.textPrimary;
    ctx.font = `600 24px ${fontSans}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.login.slice(0, 2).toUpperCase(), avCx, avCy + 1);
    ctx.textAlign = "left";
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(avCx, avCy, avSize / 2 + 1, 0, Math.PI * 2);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Handle + Archetype badge + Tagline
  const textStartX = avX + avSize + 18;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = pal.textPrimary;
  ctx.font = `600 30px ${fontSans}`;
  const handleText = `@${p.login}`;
  ctx.fillText(handleText, textStartX, headerY + 46);
  const handleWidth = ctx.measureText(handleText).width;

  // Archetype pill next to handle
  const pillX = textStartX + handleWidth + 14;
  ctx.font = `500 12px ${fontMono}`;
  const pillW = ctx.measureText(badge.title).width + 18;
  drawRoundedRect(ctx, pillX, headerY + 26, pillW, 24, 3);
  ctx.fillStyle = pal.surface2;
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = pal.textPrimary;
  ctx.textBaseline = "middle";
  ctx.fillText(badge.title, pillX + 9, headerY + 38.5);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = pal.textSecondary;
  ctx.font = `400 15px ${fontSans}`;
  ctx.fillText(truncateText(ctx, badge.tagline, 560), textStartX, headerY + 76);

  // Right summary stat pills
  const rankValue = extra?.rank
    ? `#${extra.rank} community`
    : p.isTeam
      ? "Langfuse team"
      : extra?.percentileLabel || "OSS 2026";

  const statPills = [
    { label: "PRs", value: String(p.prs) },
    { label: "Issues", value: String(p.issues) },
    { label: "Repos", value: String(Math.max(p.repos.length, 1)) },
    { label: "Status", value: rankValue },
  ];

  let statRightX = frameX + frameW - 22;
  for (let i = statPills.length - 1; i >= 0; i--) {
    const sp = statPills[i];
    ctx.font = `600 15px ${fontMono}`;
    const vw = ctx.measureText(sp.value).width;
    ctx.font = `400 11px ${fontSans}`;
    const lw = ctx.measureText(sp.label).width;
    const boxW = Math.max(vw, lw) + 26;
    const boxX = statRightX - boxW;
    const boxY = headerY + 24;
    const boxH = 56;

    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 3);
    ctx.fillStyle = pal.surface1;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = pal.textPrimary;
    ctx.font = `600 16px ${fontMono}`;
    ctx.fillText(sp.value, boxX + 13, boxY + 27);

    ctx.fillStyle = pal.textTertiary;
    ctx.font = `400 11px ${fontSans}`;
    ctx.fillText(sp.label, boxX + 13, boxY + 45);

    statRightX = boxX - 8;
  }

  // Trace Column Headers
  const colHeaderY = headerY + headerH;
  const colHeaderH = 34;
  const treeColX = frameX + 20;
  const treeColW = 540;
  const wfX = frameX + 585;
  const wfW = frameW - 605 - 92;
  const valRightX = frameX + frameW - 22;

  ctx.fillStyle = pal.surface1;
  ctx.fillRect(frameX + 1, colHeaderY + 1, frameW - 2, colHeaderH - 1);
  ctx.strokeStyle = pal.border;
  ctx.beginPath();
  ctx.moveTo(frameX, colHeaderY + colHeaderH);
  ctx.lineTo(frameX + frameW, colHeaderY + colHeaderH);
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.fillStyle = pal.textTertiary;
  ctx.font = `500 11px ${fontMono}`;
  ctx.fillText("Observation tree", treeColX, colHeaderY + colHeaderH / 2);

  const quarters = ["Q1", "Q2", "Q3", "Q4"];
  quarters.forEach((q, idx) => {
    const qx = wfX + (idx / 4) * wfW;
    ctx.fillText(q, qx + 4, colHeaderY + colHeaderH / 2);
  });

  ctx.textAlign = "right";
  ctx.fillText("Output", valRightX, colHeaderY + colHeaderH / 2);
  ctx.textAlign = "left";

  // Trace Body Area & Vertical Quarter Gridlines
  const bodyY = colHeaderY + colHeaderH;
  const footerH = 42;
  const bodyH = frameY + frameH - footerH - bodyY;

  ctx.save();
  ctx.strokeStyle = pal.gridLine;
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gx = wfX + (i / 4) * wfW;
    ctx.beginPath();
    ctx.moveTo(gx, bodyY);
    ctx.lineTo(gx, bodyY + bodyH);
    ctx.stroke();
  }
  ctx.restore();

  // Draw Span Rows
  const rowCount = spans.length;
  const rowH = Math.min(48, Math.floor((bodyH - 16) / Math.max(rowCount, 1)));
  const startRowY = bodyY + Math.floor((bodyH - rowH * rowCount) / 2);

  spans.forEach((span, idx) => {
    const ry = startRowY + idx * rowH;
    const midY = ry + rowH / 2;
    const accent = spanAccent(span.kind, pal);

    // Subtle alternating highlight on root/eval
    if (idx === 0 || span.kind === "eval") {
      ctx.fillStyle =
        theme === "dark"
          ? "rgba(255, 255, 255, 0.025)"
          : "rgba(34, 34, 32, 0.03)";
      ctx.fillRect(frameX + 1, ry + 2, frameW - 2, rowH - 4);
    }

    // Tree connector lines
    const indent = span.depth * 24;
    const xBase = treeColX + indent;

    if (span.depth > 0) {
      const parentLineX = treeColX + (span.depth - 1) * 24 + 9;
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      if (span.depth === 2) {
        const rootLineX = treeColX + 9;
        ctx.moveTo(rootLineX, ry);
        ctx.lineTo(rootLineX, ry + rowH);
      }
      ctx.moveTo(parentLineX, ry);
      ctx.lineTo(parentLineX, span.isLastAtDepth ? midY : ry + rowH);
      ctx.moveTo(parentLineX, midY);
      ctx.lineTo(xBase - 4, midY);
      ctx.stroke();
    }

    // Kind pill
    ctx.font = `600 10px ${fontMono}`;
    const pillTextW = ctx.measureText(span.kindLabel).width;
    const badgeW = Math.max(44, pillTextW + 14);
    const badgeH = 20;
    drawRoundedRect(ctx, xBase, midY - badgeH / 2, badgeW, badgeH, 3);
    ctx.fillStyle = `${accent}24`;
    ctx.fill();
    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(span.kindLabel, xBase + badgeW / 2, midY + 0.5);
    ctx.textAlign = "left";

    // Span name
    const nameX = xBase + badgeW + 10;
    const maxNameW = treeColX + treeColW - nameX;
    ctx.fillStyle = span.depth === 0 ? pal.textPrimary : pal.textSecondary;
    ctx.font = `${span.depth === 0 ? "600" : "500"} 13px ${fontMono}`;
    ctx.fillText(truncateText(ctx, span.name, maxNameW), nameX, midY + 0.5);

    // Waterfall bar
    const barX = wfX + (span.startPct / 100) * wfW;
    const barW = Math.max(12, (span.widthPct / 100) * wfW);
    const barH = span.depth === 0 ? 12 : 10;

    drawRoundedRect(ctx, barX, midY - barH / 2, barW, barH, 2.5);
    ctx.fillStyle =
      span.kind === "trace" && theme === "dark" ? pal.accent : accent;
    ctx.globalAlpha = span.depth === 0 ? 0.92 : 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Right value label
    ctx.textAlign = "right";
    ctx.fillStyle = span.kind === "eval" ? pal.green : pal.textPrimary;
    ctx.font = `500 12px ${fontMono}`;
    ctx.fillText(span.valueLabel, valRightX, midY + 0.5);
    ctx.textAlign = "left";
  });

  // Footer Bar
  const footerY = frameY + frameH - footerH;
  ctx.save();
  drawRoundedRect(ctx, frameX, footerY, frameW, footerH, 6);
  ctx.fillStyle = pal.surface1;
  ctx.fill();
  ctx.fillRect(frameX, footerY, frameW, 6);
  ctx.restore();

  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(frameX, footerY);
  ctx.lineTo(frameX + frameW, footerY);
  ctx.stroke();

  const footMidY = footerY + footerH / 2;
  ctx.textBaseline = "middle";
  ctx.fillStyle = pal.textSecondary;
  ctx.font = `500 12px ${fontMono}`;
  ctx.fillText("langfuse.com/wrapped", frameX + 20, footMidY + 0.5);

  ctx.textAlign = "right";
  ctx.fillStyle = pal.textTertiary;
  ctx.font = `400 12px ${fontSans}`;
  ctx.fillText(
    "Part of 359 community merged PRs in 2026 (+53% vs 2025)",
    frameX + frameW - 20,
    footMidY + 0.5,
  );
  ctx.textAlign = "left";

  try {
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `langfuse-wrapped-2026-trace-${p.login}.png`;
    link.href = dataUrl;
    link.click();
  } catch {
    if (p.avatarUrl) {
      await downloadTraceCardPng(
        { ...p, avatarUrl: "" },
        badge,
        spans,
        theme,
        extra,
      );
    }
  }
}

export function ContributorTraceCard({
  participant,
  badge,
  extra,
  shareText,
}: {
  participant: TraceParticipant;
  badge: ContributorBadge;
  extra?: TraceContributorExtra;
  shareText: string;
}) {
  const [cardTheme, setCardTheme] = useState<CardThemeMode>("dark");
  const [selectedSpanId, setSelectedSpanId] = useState<string>("root");
  const [downloading, setDownloading] = useState(false);

  const traceId = useMemo(
    () => getTraceId(participant.login),
    [participant.login],
  );
  const spans = useMemo(
    () => buildTraceSpans(participant, badge, extra),
    [participant, badge, extra],
  );

  const activeSpan =
    spans.find((s) => s.id === selectedSpanId) ?? spans[0] ?? null;
  const palette = PALETTES[cardTheme];

  const rankBadge = extra?.rank
    ? `#${extra.rank} community`
    : participant.isTeam
      ? "Langfuse team"
      : extra?.percentileLabel || "OSS 2026";

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadTraceCardPng(participant, badge, spans, cardTheme, extra);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Live Langfuse Trace Card Preview */}
      <div
        style={SCOPED_THEME_VARS[cardTheme]}
        className="rounded-[4px] border border-line-structure bg-surface-bg text-text-primary overflow-hidden shadow-sm"
      >
        {/* Top Trace Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-surface-1 border-b border-line-structure text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: palette.green }}
              aria-hidden="true"
            />
            <span className="rounded-[2px] border border-line-structure bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-text-primary">
              TRACE
            </span>
            <span className="text-text-secondary truncate">{traceId}</span>
            <span className="hidden sm:inline text-text-tertiary">
              env: oss-2026
            </span>
          </div>
          <span className="text-[11px] font-sans font-medium text-text-primary">
            Langfuse Wrapped 2026
          </span>
        </div>

        {/* Contributor Header */}
        <div className="px-4 py-4 border-b border-line-structure flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {participant.avatarUrl ? (
              <img
                src={participant.avatarUrl}
                alt={participant.login}
                className="h-12 w-12 rounded-full object-cover border border-line-structure shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-full border border-line-structure bg-surface-2 flex items-center justify-center text-[14px] font-semibold text-text-primary shrink-0">
                {participant.login.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[19px] font-medium font-analog text-text-primary truncate leading-tight">
                  @{participant.login}
                </span>
                <span className="rounded-[2px] border border-line-structure bg-surface-2 px-2 py-0.5 text-[11px] font-mono text-text-primary">
                  {badge.title}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-text-secondary leading-snug">
                {badge.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
            <div className="rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-1.5">
              <div className="text-[13px] font-mono font-semibold tabular-nums text-text-primary leading-tight">
                {participant.prs}
              </div>
              <div className="text-[10px] text-text-tertiary">PRs</div>
            </div>
            <div className="rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-1.5">
              <div className="text-[13px] font-mono font-semibold tabular-nums text-text-primary leading-tight">
                {participant.issues}
              </div>
              <div className="text-[10px] text-text-tertiary">Issues</div>
            </div>
            <div className="rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-1.5">
              <div className="text-[13px] font-mono font-semibold tabular-nums text-text-primary leading-tight">
                {Math.max(participant.repos.length, 1)}
              </div>
              <div className="text-[10px] text-text-tertiary">Repos</div>
            </div>
            <div className="rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-1.5">
              <div className="text-[12px] font-mono font-semibold text-text-primary leading-tight whitespace-nowrap">
                {rankBadge}
              </div>
              <div className="text-[10px] text-text-tertiary">Status</div>
            </div>
          </div>
        </div>

        {/* Trace Column Header */}
        <div className="grid grid-cols-12 items-center px-3 sm:px-4 py-1.5 bg-surface-1 border-b border-line-structure text-[10px] font-mono text-text-tertiary">
          <div className="col-span-9 sm:col-span-6">Observation tree</div>
          <div className="hidden sm:grid sm:col-span-4 grid-cols-4">
            <span>Q1</span>
            <span>Q2</span>
            <span>Q3</span>
            <span>Q4</span>
          </div>
          <div className="col-span-3 sm:col-span-2 text-right">Output</div>
        </div>

        {/* Trace Waterfall Rows */}
        <div className="divide-y divide-line-structure/40 py-1">
          {spans.map((span) => {
            const accent = spanAccent(span.kind, palette);
            const isSelected = activeSpan?.id === span.id;
            const barColor =
              span.kind === "trace" && cardTheme === "dark"
                ? palette.accent
                : accent;

            return (
              <button
                key={span.id}
                type="button"
                onClick={() => setSelectedSpanId(span.id)}
                onMouseEnter={() => setSelectedSpanId(span.id)}
                className={cn(
                  "w-full text-left grid grid-cols-12 items-center gap-2 px-3 sm:px-4 py-2 transition-colors cursor-pointer",
                  isSelected ? "bg-surface-1" : "hover:bg-surface-1/60",
                )}
              >
                {/* Tree + Kind Pill + Name */}
                <div className="col-span-9 sm:col-span-6 flex items-center gap-1.5 min-w-0">
                  {span.depth > 0 && (
                    <span
                      className="shrink-0 font-mono text-[11px] text-text-tertiary select-none"
                      style={{ paddingLeft: `${(span.depth - 1) * 14}px` }}
                      aria-hidden="true"
                    >
                      {span.isLastAtDepth ? "└─" : "├─"}
                    </span>
                  )}
                  <span
                    className="shrink-0 rounded-[2px] px-1.5 py-0.5 text-[9px] font-mono font-semibold leading-none border"
                    style={{
                      color: accent,
                      backgroundColor: `${accent}1f`,
                      borderColor: `${accent}66`,
                    }}
                  >
                    {span.kindLabel}
                  </span>
                  <span
                    className={cn(
                      "font-mono text-[12px] truncate",
                      span.depth === 0
                        ? "font-semibold text-text-primary"
                        : "text-text-secondary",
                    )}
                    title={span.name}
                  >
                    {span.name}
                  </span>
                </div>

                {/* Waterfall Timeline Bar */}
                <div className="hidden sm:block sm:col-span-4 relative h-4">
                  <div
                    className="absolute inset-0 grid grid-cols-4 pointer-events-none"
                    aria-hidden="true"
                  >
                    <div className="border-l border-dashed border-line-structure/60" />
                    <div className="border-l border-dashed border-line-structure/60" />
                    <div className="border-l border-dashed border-line-structure/60" />
                    <div className="border-l border-r border-dashed border-line-structure/60" />
                  </div>
                  <div
                    className={cn(
                      "absolute top-1/2 -translate-y-1/2 rounded-[2px]",
                      span.depth === 0 ? "h-2.5" : "h-2",
                    )}
                    style={{
                      left: `${span.startPct}%`,
                      width: `${Math.max(8, span.widthPct)}%`,
                      backgroundColor: barColor,
                      opacity: span.depth === 0 ? 0.92 : 0.85,
                    }}
                  />
                </div>

                {/* Right Output Value */}
                <div
                  className="col-span-3 sm:col-span-2 text-right font-mono text-[11px] tabular-nums truncate"
                  style={{
                    color:
                      span.kind === "eval"
                        ? palette.green
                        : palette.textPrimary,
                  }}
                >
                  {span.valueLabel}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Span Inspector Bar */}
        {activeSpan && (
          <div className="px-4 py-2 bg-surface-1/70 border-t border-line-structure text-[11px] font-mono text-text-secondary flex flex-wrap items-center justify-between gap-2">
            <span className="truncate">
              <span className="text-text-tertiary">span: </span>
              {activeSpan.detail}
            </span>
            <span className="text-text-tertiary shrink-0">status: OK</span>
          </div>
        )}

        {/* Trace Card Footer */}
        <div className="px-4 py-2 bg-surface-1 border-t border-line-structure flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-mono text-text-secondary">
            langfuse.com/wrapped
          </span>
          <span className="text-text-tertiary">
            Part of 359 community merged PRs in 2026 (+53% vs 2025)
          </span>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 p-0.5 text-[12px]">
          <button
            type="button"
            onClick={() => setCardTheme("dark")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] transition-colors cursor-pointer",
              cardTheme === "dark"
                ? "bg-surface-bg text-text-primary border border-line-structure font-medium"
                : "text-text-tertiary hover:text-text-primary",
            )}
          >
            <Moon className="w-3.5 h-3.5" />
            Dark trace
          </button>
          <button
            type="button"
            onClick={() => setCardTheme("light")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] transition-colors cursor-pointer",
              cardTheme === "light"
                ? "bg-surface-bg text-text-primary border border-line-structure font-medium"
                : "text-text-tertiary hover:text-text-primary",
            )}
          >
            <Sun className="w-3.5 h-3.5" />
            Light trace
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="small"
            wrapperClassName="w-auto"
            onClick={handleDownload}
            disabled={downloading}
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? "Exporting PNG..." : "Download trace PNG"}
          </Button>
          <Button
            variant="secondary"
            size="small"
            wrapperClassName="w-auto"
            href={`https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Share on X
          </Button>
        </div>
      </div>
    </div>
  );
}
