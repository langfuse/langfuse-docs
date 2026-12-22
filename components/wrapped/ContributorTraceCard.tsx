"use client";

import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CornerBox } from "@/components/ui/corner-box";
import { TextHighlight } from "@/components/ui/text-highlight";
import {
  ObservationTree,
  type ObservationKind,
  type ObservationNode,
} from "./ObservationTree";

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
  highlightPr?: TraceHighlightPr | null;
}

export interface ContributorBadge {
  title: string;
  tagline: string;
}

interface StatCell {
  value: string;
  label: string;
}

function getStandingLabel(
  participant: TraceParticipant,
  extra?: TraceContributorExtra,
): string {
  if (extra?.rank) return `Top #${extra.rank} OSS`;
  if (participant.isTeam) return "Core team";
  return "OSS";
}

function buildStatCells(
  participant: TraceParticipant,
  extra?: TraceContributorExtra,
): StatCell[] {
  const cells: StatCell[] = [];

  if (participant.prs > 0) {
    cells.push({
      value: String(participant.prs),
      label: participant.prs === 1 ? "Merged PR" : "Merged PRs",
    });
  }
  if (participant.issues > 0) {
    cells.push({
      value: String(participant.issues),
      label: participant.issues === 1 ? "Issue" : "Issues",
    });
  }
  if (participant.discussions > 0) {
    cells.push({
      value: String(participant.discussions),
      label: participant.discussions === 1 ? "Discussion" : "Discussions",
    });
  }
  if (participant.repos.length > 0 && cells.length < 3) {
    cells.push({
      value: String(participant.repos.length),
      label: participant.repos.length === 1 ? "Repository" : "Repositories",
    });
  }
  if (cells.length < 2) {
    if (participant.isTeam) {
      cells.push({ value: "Core", label: "Team" });
    } else if (extra?.rank) {
      cells.push({ value: `#${extra.rank}`, label: "Rank" });
    } else {
      cells.push({ value: "2026", label: "OSS" });
    }
  }

  return cells.slice(0, 3);
}

function buildContributorTree(
  participant: TraceParticipant,
  extra?: TraceContributorExtra,
): ObservationNode[] {
  const children: ObservationNode[] = [];

  if (participant.prs > 0) {
    children.push({
      id: "prs",
      name: "merged-prs",
      kind: "generation",
      meta: `${participant.prs} ${participant.prs === 1 ? "PR" : "PRs"}`,
      chips: extra?.highlightPr
        ? [{ label: `${extra.highlightPr.repo}#${extra.highlightPr.number}` }]
        : undefined,
    });
  }

  if (participant.issues > 0) {
    children.push({
      id: "issues",
      name: "issues-opened",
      kind: "tool",
      meta: `${participant.issues} ${participant.issues === 1 ? "issue" : "issues"}`,
    });
  }

  if (participant.discussions > 0) {
    children.push({
      id: "discussions",
      name: "discussions",
      kind: "event",
      meta: `${participant.discussions} ${participant.discussions === 1 ? "thread" : "threads"}`,
    });
  }

  if (participant.repos.length > 0) {
    const displayedRepos =
      participant.repos.length <= 3
        ? participant.repos
        : participant.repos.slice(0, 2);
    const repoChildren: ObservationNode[] = displayedRepos.map((repo) => ({
      id: `repo-${repo}`,
      name: repo,
      kind: "tool",
    }));
    if (participant.repos.length > 3) {
      repoChildren.push({
        id: "repo-more",
        name: `+${participant.repos.length - 2} more`,
        kind: "event",
      });
    }
    children.push({
      id: "repos",
      name: "repositories",
      kind: "span",
      meta: `${participant.repos.length} ${participant.repos.length === 1 ? "repo" : "repos"}`,
      children: repoChildren,
    });
  } else {
    children.push({
      id: "community",
      name: "langfuse-community",
      kind: "span",
      meta: "2026",
    });
  }

  const rootChip = participant.isTeam ? { label: "team: core" } : undefined;

  return [
    {
      id: "root",
      name: `@${participant.login}`,
      kind: "agent",
      meta: "2026",
      selected: true,
      chips: rootChip ? [rootChip] : undefined,
      children,
    },
  ];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function loadImage(src: string, anonymous = false) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    if (anonymous) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (
    clipped.length > 1 &&
    ctx.measureText(`${clipped}...`).width > maxWidth
  ) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped.trimEnd()}...`;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) lines.length = maxLines;
  if (lines.length === maxLines) {
    lines[maxLines - 1] = truncateText(ctx, lines[maxLines - 1], maxWidth);
  }
  return lines;
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  color: string,
  lineWidth = 3,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + size);
  ctx.lineTo(x, y);
  ctx.lineTo(x + size, y);
  // Top-right
  ctx.moveTo(x + w - size, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + size);
  // Bottom-left
  ctx.moveTo(x, y + h - size);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + size, y + h);
  // Bottom-right
  ctx.moveTo(x + w - size, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - size);
  ctx.stroke();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawDiagonalHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  spacing = 8,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let offset = -h; offset < w + h; offset += spacing) {
    ctx.moveTo(x + offset, y + h);
    ctx.lineTo(x + offset + h, y);
  }
  ctx.stroke();
  ctx.restore();
}

interface CanvasTraceRow {
  label: string;
  count?: string;
  kind: ObservationKind;
  color: string;
  barColor: string;
  depth: number;
  isRoot?: boolean;
  barStart: number;
  barSpan: number;
}

function drawObservationIcon(
  ctx: CanvasRenderingContext2D,
  kind: ObservationKind,
  cx: number,
  cy: number,
  color: string,
  scale = 1.25,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "agent") {
    drawRoundedRect(ctx, -5.5, -3.5, 11, 8.5, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(0, -6.2);
    ctx.moveTo(-1.8, -6.2);
    ctx.lineTo(1.8, -6.2);
    ctx.moveTo(-7, 0.5);
    ctx.lineTo(-5.5, 0.5);
    ctx.moveTo(5.5, 0.5);
    ctx.lineTo(7, 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-2.2, 0.6, 0.95, 0, Math.PI * 2);
    ctx.arc(2.2, 0.6, 0.95, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "generation") {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const x1 = Math.cos(a) * 5.8;
      const y1 = Math.sin(a) * 5.8;
      const a2 = a + Math.PI / 4;
      const x2 = Math.cos(a2) * 2.1;
      const y2 = Math.sin(a2) * 2.1;
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (kind === "span") {
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(-3.5, -2.6);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-3.5, 2.6);
    ctx.moveTo(3.5, -2.6);
    ctx.lineTo(6, 0);
    ctx.lineTo(3.5, 2.6);
    ctx.stroke();
  } else if (kind === "tool") {
    ctx.beginPath();
    ctx.moveTo(-4.8, 4.8);
    ctx.lineTo(1.2, -1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2.8, -2.8, 3.1, 0.35 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function buildCanvasTraceRows(
  participant: TraceParticipant,
  colors: {
    agent: string;
    agentBar: string;
    gen: string;
    genBar: string;
    span: string;
    spanBar: string;
    tool: string;
    toolBar: string;
    muted: string;
  },
): CanvasTraceRow[] {
  const totalUnits = Math.max(
    participant.prs + participant.issues + participant.discussions,
    1,
  );
  const rows: CanvasTraceRow[] = [
    {
      label: `@${participant.login}`,
      kind: "agent",
      color: colors.agent,
      barColor: colors.agentBar,
      depth: 0,
      isRoot: true,
      barStart: 0,
      barSpan: 1,
    },
  ];

  if (participant.prs > 0) {
    rows.push({
      label: "merged-prs",
      count: `${participant.prs} ${participant.prs === 1 ? "PR" : "PRs"}`,
      kind: "generation",
      color: colors.gen,
      barColor: colors.genBar,
      depth: 1,
      barStart: 0.08,
      barSpan: Math.min(0.84, Math.max(0.45, participant.prs / totalUnits)),
    });
  }

  if (participant.issues > 0) {
    rows.push({
      label: "issues-opened",
      count: String(participant.issues),
      kind: "tool",
      color: colors.tool,
      barColor: colors.toolBar,
      depth: 1,
      barStart: 0.2,
      barSpan: Math.min(0.68, Math.max(0.32, participant.issues / totalUnits)),
    });
  }

  if (participant.discussions > 0 && rows.length < 4) {
    rows.push({
      label: "discussions",
      count: String(participant.discussions),
      kind: "event",
      color: colors.agent,
      barColor: colors.agentBar,
      depth: 1,
      barStart: 0.3,
      barSpan: Math.min(
        0.58,
        Math.max(0.28, participant.discussions / totalUnits),
      ),
    });
  }

  if (participant.repos.length > 0) {
    rows.push({
      label: "repositories",
      count: String(participant.repos.length),
      kind: "span",
      color: colors.span,
      barColor: colors.spanBar,
      depth: 1,
      barStart: 0.16,
      barSpan: Math.min(0.76, Math.max(0.44, participant.repos.length / 6)),
    });
    const primaryRepo = participant.repos[0];
    const repoSuffix =
      participant.repos.length > 1
        ? `+${participant.repos.length - 1} more`
        : undefined;
    rows.push({
      label: primaryRepo,
      count: repoSuffix,
      kind: "tool",
      color: colors.tool,
      barColor: colors.toolBar,
      depth: 2,
      barStart: 0.24,
      barSpan: 0.48,
    });
  } else {
    rows.push({
      label: "langfuse-community",
      count: "2026",
      kind: "span",
      color: colors.span,
      barColor: colors.spanBar,
      depth: 1,
      barStart: 0.16,
      barSpan: 0.64,
    });
  }

  return rows.slice(0, 5);
}

async function downloadContributorCard(
  participant: TraceParticipant,
  badge: ContributorBadge,
  name: string,
  hasDistinctName: boolean,
  standing: string,
  stats: StatCell[],
  extra?: TraceContributorExtra,
) {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const rootStyles = getComputedStyle(document.documentElement);
  const bodyStyles = getComputedStyle(document.body);
  const token = (varName: string, fallback: string) =>
    rootStyles.getPropertyValue(varName).trim() || fallback;

  // High-readability Langfuse light architectural palette (big type for X feeds,
  // crisp warm paper + charcoal ink + electric highlighter yellow).
  const matBg = "#ecece6";
  const paperBg = "#fafaf6";
  const paperHeaderBg = "#fafaf6";
  const paperFooterBg = "#f4f4ee";
  const traceBg = "#f1f1eb";
  const traceRowBg = "#fafaf7";
  const statBg = "#f2f2ec";
  const ink = "#161614";
  const textSecondary = "#40403a";
  const textMuted = "#5c5c55";
  const borderHairline = "#dfdfd8";
  const borderControl = "#cfcfc7";
  const highlightYellow = "#fbff7a";
  const greenDot = "#16a34a";
  const greenBg = "#dcfce7";
  const greenBorder = "#86efac";
  const greenInk = "#166534";

  const traceColors = {
    agent: "#4f46e5",
    agentBar: "#6366f1",
    gen: "#db2777",
    genBar: "#ec4899",
    span: "#0284c7",
    spanBar: "#0ea5e9",
    tool: "#d97706",
    toolBar: "#f59e0b",
    muted: "#75756e",
  };

  const analogFont =
    token("--font-analog", "Georgia, serif") || "Georgia, serif";
  const sansFont = bodyStyles.fontFamily || "system-ui, sans-serif";
  const monoFont =
    token("--font-geist-mono", "") ||
    token("--font-mono", "") ||
    "ui-monospace, SFMono-Regular, Menlo, monospace";

  const width = 1200;
  const height = 630;
  const dpr = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  // Outer architectural mat with subtle blueprint grid + diagonal hatch corners
  ctx.fillStyle = matBg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(24, 24, 22, 0.048)";
  ctx.lineWidth = 1;
  const gridStep = 28;
  ctx.beginPath();
  for (let gx = gridStep; gx < width; gx += gridStep) {
    ctx.moveTo(gx + 0.5, 0);
    ctx.lineTo(gx + 0.5, height);
  }
  for (let gy = gridStep; gy < height; gy += gridStep) {
    ctx.moveTo(0, gy + 0.5);
    ctx.lineTo(width, gy + 0.5);
  }
  ctx.stroke();

  drawDiagonalHatch(
    ctx,
    width - 320,
    0,
    320,
    180,
    "rgba(24, 24, 22, 0.075)",
    7,
  );
  drawDiagonalHatch(
    ctx,
    0,
    height - 160,
    280,
    160,
    "rgba(24, 24, 22, 0.075)",
    7,
  );

  // Main card geometry (matches Big-Type Split layout with light trace panel)
  const pad = 24;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2; // 1152
  const cardH = height - pad * 2; // 582
  const headerH = 68;
  const footerH = 54;
  const bodyY = cardY + headerH;
  const bodyH = cardH - headerH - footerH; // 460
  const splitX = cardX + 670;
  const rightW = cardX + cardW - splitX; // 482

  // Card base fills (light paper left, subtle warm alabaster trace panel right)
  ctx.fillStyle = paperBg;
  ctx.fillRect(cardX, cardY, splitX - cardX, cardH);

  ctx.fillStyle = traceBg;
  ctx.fillRect(splitX, cardY, rightW, cardH);

  // Header & footer band fills
  ctx.fillStyle = paperHeaderBg;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  ctx.fillStyle = paperFooterBg;
  ctx.fillRect(cardX, bodyY + bodyH, splitX - cardX, footerH);
  ctx.fillStyle = paperHeaderBg;
  ctx.fillRect(splitX, bodyY + bodyH, rightW, footerH);

  // Crisp structural borders & dividers
  ctx.strokeStyle = borderHairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX, bodyY);
  ctx.lineTo(cardX + cardW, bodyY);
  ctx.moveTo(cardX, bodyY + bodyH);
  ctx.lineTo(cardX + cardW, bodyY + bodyH);
  ctx.stroke();

  // Bold outer ink frame + crisp vertical column divider
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  ctx.beginPath();
  ctx.moveTo(splitX, cardY);
  ctx.lineTo(splitX, cardY + cardH);
  ctx.stroke();

  // Heavy outer architectural corner ticks
  drawCornerBrackets(
    ctx,
    cardX - 6,
    cardY - 6,
    cardW + 12,
    cardH + 12,
    16,
    ink,
    3,
  );

  // ── LEFT HEADER: Langfuse wordmark + yellow Wrapped 2026 badge + standing pill ──
  const leftPad = 28;
  try {
    const logo = await loadImage("/langfuse_logo.svg");
    const logoH = 31;
    const logoW = (logo.width / logo.height) * logoH;
    ctx.drawImage(
      logo,
      cardX + leftPad,
      cardY + (headerH - logoH) / 2,
      logoW,
      logoH,
    );

    const sepX = cardX + leftPad + logoW + 14;
    ctx.strokeStyle = borderControl;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sepX, cardY + 21);
    ctx.lineTo(sepX, cardY + headerH - 21);
    ctx.stroke();

    const wrappedText = "Wrapped 2026";
    ctx.font = `500 18px ${monoFont}`;
    const wrappedW = ctx.measureText(wrappedText).width + 24;
    const wrappedH = 32;
    const wrappedX = sepX + 14;
    const wrappedY = cardY + (headerH - wrappedH) / 2;
    ctx.fillStyle = highlightYellow;
    drawRoundedRect(ctx, wrappedX, wrappedY, wrappedW, wrappedH, 2.5);
    ctx.fill();
    ctx.strokeStyle = "rgba(22, 22, 20, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      wrappedText,
      wrappedX + wrappedW / 2,
      wrappedY + wrappedH / 2 + 0.5,
    );
  } catch {
    ctx.fillStyle = ink;
    ctx.font = `500 24px ${analogFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Langfuse Wrapped 2026", cardX + leftPad, cardY + headerH / 2);
  }

  // Standing pill on right of left header
  ctx.font = `500 17px ${monoFont}`;
  const pillW = ctx.measureText(standing).width + 24;
  const pillH = 32;
  const pillX = splitX - leftPad - pillW;
  const pillY = cardY + (headerH - pillH) / 2;
  ctx.fillStyle = statBg;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 2.5);
  ctx.fill();
  ctx.strokeStyle = borderControl;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = textSecondary;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(standing, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

  // ── LEFT BODY: Big-type identity, yellow-highlighted archetype, tagline, stats ──
  const leftX = cardX + leftPad;
  const leftInnerW = splitX - cardX - leftPad * 2;
  const avatarR = 39;
  const avatarCx = leftX + avatarR;
  const avatarCy = bodyY + 66;

  // Hard offset ink shadow behind avatar
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(avatarCx + 4, avatarCy + 4, avatarR, 0, Math.PI * 2);
  ctx.fill();

  let avatarDrawn = false;
  if (participant.avatarUrl) {
    try {
      const avatar = await loadImage(participant.avatarUrl, true);
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(
        avatar,
        avatarCx - avatarR,
        avatarCy - avatarR,
        avatarR * 2,
        avatarR * 2,
      );
      ctx.restore();
      avatarDrawn = true;
    } catch {
      avatarDrawn = false;
    }
  }

  if (!avatarDrawn) {
    ctx.fillStyle = statBg;
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.font = `500 28px ${analogFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(name), avatarCx, avatarCy + 1);
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
  ctx.stroke();

  const nameX = leftX + avatarR * 2 + 22;
  const nameMaxW = leftInnerW - avatarR * 2 - 22;
  const primaryIdentity = hasDistinctName ? name : `@${participant.login}`;

  let handleSize = 40;
  ctx.font = `500 ${handleSize}px ${analogFont}`;
  while (ctx.measureText(primaryIdentity).width > nameMaxW && handleSize > 26) {
    handleSize -= 2;
    ctx.font = `500 ${handleSize}px ${analogFont}`;
  }

  const secondaryIdentity = hasDistinctName
    ? `@${participant.login}`
    : participant.isTeam
      ? "Langfuse Core Team"
      : "GitHub Open Source";

  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    truncateText(ctx, primaryIdentity, nameMaxW),
    nameX,
    avatarCy - 12,
  );
  ctx.fillStyle = textMuted;
  ctx.font = `500 18px ${monoFont}`;
  ctx.fillText(
    truncateText(ctx, secondaryIdentity, nameMaxW),
    nameX,
    avatarCy + 20,
  );

  // Hero archetype in bold #fbff7a highlighter block with hard ink shadow
  const hlPadX = 18;
  let titleSize = 72;
  ctx.font = `500 ${titleSize}px ${analogFont}`;
  while (
    ctx.measureText(badge.title).width + hlPadX * 2 > leftInnerW - 6 &&
    titleSize > 42
  ) {
    titleSize -= 2;
    ctx.font = `500 ${titleSize}px ${analogFont}`;
  }
  const titleMetrics = ctx.measureText(badge.title);
  const hlW = titleMetrics.width + hlPadX * 2;
  const hlH = titleSize * 1.18;
  const hlY = bodyY + 146;

  // Hard offset shadow
  ctx.fillStyle = ink;
  drawRoundedRect(ctx, leftX + 5, hlY + 5, hlW, hlH, 3);
  ctx.fill();

  ctx.fillStyle = highlightYellow;
  drawRoundedRect(ctx, leftX, hlY, hlW, hlH, 3);
  ctx.fill();

  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(badge.title, leftX + hlPadX, hlY + hlH / 2 + 2);

  // Tagline directly beneath archetype
  ctx.fillStyle = textSecondary;
  ctx.font = `400 24px ${sansFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const taglineLines = wrapLines(ctx, badge.tagline, leftInnerW, 2);
  const taglineStartY = hlY + hlH + 38;
  taglineLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, taglineStartY + idx * 30);
  });

  // Bottom KPI strip on left column
  const stripH = 104;
  const stripY = bodyY + bodyH - 22 - stripH;
  ctx.fillStyle = statBg;
  ctx.fillRect(leftX, stripY, leftInnerW, stripH);
  ctx.strokeStyle = borderControl;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(leftX, stripY, leftInnerW, stripH);

  const cellW = leftInnerW / stats.length;
  stats.forEach((cell, idx) => {
    const cx = leftX + idx * cellW;
    if (idx > 0) {
      ctx.strokeStyle = borderControl;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, stripY);
      ctx.lineTo(cx, stripY + stripH);
      ctx.stroke();
    }

    if (stats.length <= 2) {
      // Generous side-by-side numeral + label for 2 stats (high X legibility)
      ctx.fillStyle = ink;
      ctx.font = `500 64px ${analogFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const valW = ctx.measureText(cell.value).width;
      const baseLineY = stripY + 74;
      ctx.fillText(cell.value, cx + 22, baseLineY);

      ctx.fillStyle = textSecondary;
      ctx.font = `500 22px ${sansFont}`;
      ctx.fillText(
        truncateText(ctx, cell.label, cellW - 22 - valW - 28),
        cx + 22 + valW + 14,
        baseLineY - 2,
      );
    } else {
      // Clean stacked numeral + label for 3 stats so nothing crowds
      ctx.fillStyle = ink;
      ctx.font = `500 48px ${analogFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(cell.value, cx + 18, stripY + 58);

      ctx.fillStyle = textSecondary;
      ctx.font = `500 18px ${sansFont}`;
      ctx.fillText(
        truncateText(ctx, cell.label, cellW - 28),
        cx + 18,
        stripY + 86,
      );
    }
  });

  // Left footer
  ctx.fillStyle = ink;
  ctx.font = `500 19px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("langfuse.com/wrapped", leftX, bodyY + bodyH + footerH / 2 + 1);

  // ── RIGHT HEADER: Clean light Trace bar + yellow 365d pill ──
  const rightPad = 24;
  ctx.fillStyle = greenDot;
  ctx.beginPath();
  ctx.arc(splitX + rightPad + 5, cardY + headerH / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ink;
  ctx.font = `500 21px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Trace", splitX + rightPad + 20, cardY + headerH / 2 + 1);

  const durText = "365d";
  ctx.font = `500 19px ${monoFont}`;
  const durW = ctx.measureText(durText).width + 24;
  const durH = 32;
  const durX = cardX + cardW - rightPad - durW;
  const durY = cardY + (headerH - durH) / 2;
  ctx.fillStyle = highlightYellow;
  drawRoundedRect(ctx, durX, durY, durW, durH, 2.5);
  ctx.fill();
  ctx.strokeStyle = "rgba(22, 22, 20, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(durText, durX + durW / 2, durY + durH / 2 + 0.5);

  // ── RIGHT BODY: Clean Light Langfuse Trace Waterfall Cards ──
  const traceRows = buildCanvasTraceRows(participant, traceColors);
  const compact = traceRows.length >= 5;
  const rowCardH = compact ? 68 : 82;
  const rowGap = compact ? 13 : 16;
  const totalStackH =
    traceRows.length * rowCardH + (traceRows.length - 1) * rowGap;
  let rowY = bodyY + Math.max(18, (bodyH - totalStackH) / 2);

  traceRows.forEach((row) => {
    const indent = row.depth * (compact ? 14 : 16);
    const rx = splitX + rightPad + indent;
    const rw = rightW - rightPad * 2 - indent;

    // Subtle card fill + crisp border (no black box!)
    ctx.fillStyle = traceRowBg;
    drawRoundedRect(ctx, rx, rowY, rw, rowCardH, 3);
    ctx.fill();
    ctx.strokeStyle = row.isRoot ? ink : borderControl;
    ctx.lineWidth = row.isRoot ? 2 : 1.5;
    ctx.stroke();

    if (row.isRoot) {
      // Crisp electric yellow left accent stripe on root span
      ctx.fillStyle = highlightYellow;
      ctx.fillRect(rx + 2, rowY + 2, 5, rowCardH - 4);
    }

    const innerPadX = row.isRoot ? 18 : 16;
    const topCenterY = rowY + (compact ? 24 : 28);
    const iconScale = compact ? 1.15 : 1.25;
    const iconCx = rx + innerPadX + 8;

    drawObservationIcon(
      ctx,
      row.kind,
      iconCx,
      topCenterY,
      row.color,
      iconScale,
    );

    // Optional right-aligned count
    let countReserve = 0;
    if (row.count) {
      ctx.fillStyle = textMuted;
      ctx.font = `500 ${compact ? 17 : 19}px ${monoFont}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(row.count, rx + rw - 16, topCenterY + 0.5);
      countReserve = ctx.measureText(row.count).width + 14;
    }

    const labelX = iconCx + 18;
    const labelMaxW = rx + rw - labelX - 16 - countReserve;
    ctx.fillStyle = ink;
    ctx.font = `500 ${compact ? 18 : 20}px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      truncateText(ctx, row.label, labelMaxW),
      labelX,
      topCenterY + 0.5,
    );

    // Chunky waterfall bar underneath
    const trackX = rx + innerPadX;
    const trackW = rw - innerPadX - 16;
    const trackH = compact ? 9 : 11;
    const trackY = rowY + rowCardH - (compact ? 19 : 23);

    ctx.fillStyle = "#e4e4dc";
    drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 2);
    ctx.fill();

    const segX = trackX + trackW * row.barStart;
    const segW = Math.min(
      Math.max(18, trackW * row.barSpan),
      trackX + trackW - segX,
    );
    ctx.fillStyle = row.barColor;
    drawRoundedRect(ctx, segX, trackY, segW, trackH, 2);
    ctx.fill();

    rowY += rowCardH + rowGap;
  });

  // ── RIGHT FOOTER: Featured PR or 2026 + Shipped badge ──
  const rightFooterCy = bodyY + bodyH + footerH / 2 + 1;
  const statusText = participant.prs > 0 ? "Shipped" : "Active";
  ctx.font = `500 18px ${monoFont}`;
  const stW = ctx.measureText(statusText).width + 24;
  const stH = 30;
  const stX = cardX + cardW - rightPad - stW;
  const stY = bodyY + bodyH + (footerH - stH) / 2;
  ctx.fillStyle = greenBg;
  drawRoundedRect(ctx, stX, stY, stW, stH, 2.5);
  ctx.fill();
  ctx.strokeStyle = greenBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = greenInk;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(statusText, stX + stW / 2, stY + stH / 2 + 0.5);

  if (extra?.highlightPr) {
    ctx.fillStyle = highlightYellow;
    ctx.fillRect(splitX + rightPad, bodyY + bodyH + 14, 4, footerH - 28);

    ctx.fillStyle = ink;
    ctx.font = `500 17px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const prRef = `${extra.highlightPr.repo}#${extra.highlightPr.number}`;
    const maxPrW = stX - (splitX + rightPad + 14) - 14;
    ctx.fillText(
      truncateText(ctx, prRef, maxPrW),
      splitX + rightPad + 14,
      rightFooterCy,
    );
  } else {
    ctx.fillStyle = textMuted;
    ctx.font = `500 19px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("2026", splitX + rightPad, rightFooterCy);
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `langfuse-wrapped-2026-${participant.login}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  const [downloading, setDownloading] = useState(false);
  const trimmedName = extra?.name?.trim() || "";
  const hasDistinctName =
    Boolean(trimmedName) &&
    trimmedName.toLowerCase() !== participant.login.toLowerCase();
  const name = hasDistinctName ? trimmedName : participant.login;
  const standing = getStandingLabel(participant, extra);
  const stats = buildStatCells(participant, extra);
  const treeNodes = buildContributorTree(participant, extra);

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadContributorCard(
        participant,
        badge,
        name,
        hasDistinctName,
        standing,
        stats,
        extra,
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <CornerBox className="overflow-hidden bg-surface-bg text-text-primary">
        <div className="border-b border-line-structure bg-surface-1/60 px-5 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/langfuse_logo.svg"
              alt="Langfuse"
              className="h-5 w-auto dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/langfuse_logo_white.svg"
              alt="Langfuse"
              className="hidden h-5 w-auto dark:block"
            />
            <span className="h-3.5 w-px bg-line-structure" aria-hidden />
            <TextHighlight
              highlightClassName="inset-y-0 h-full top-0 translate-y-0 rounded-[2px]"
              className="px-1.5 py-0.5 font-mono text-[12px] font-medium text-text-primary dark:text-surface-bg"
            >
              Wrapped 2026
            </TextHighlight>
          </div>
          <span className="rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-0.5 font-mono text-[12px] font-medium tabular-nums text-text-secondary">
            {standing}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-line-structure">
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-6 bg-surface-bg">
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-3.5 min-w-0">
                {participant.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={participant.avatarUrl}
                    alt={name}
                    className="h-14 w-14 shrink-0 rounded-full object-cover border-2 border-text-primary bg-surface-1"
                  />
                ) : (
                  <span className="h-14 w-14 shrink-0 rounded-full border-2 border-text-primary bg-surface-1 flex items-center justify-center font-analog text-[18px] font-medium text-text-primary">
                    {getInitials(name)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="font-analog text-[22px] sm:text-[26px] font-medium leading-tight text-text-primary truncate">
                    {hasDistinctName ? name : `@${participant.login}`}
                  </div>
                  <a
                    href={`https://github.com/${participant.login}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[12px] text-text-tertiary hover:text-text-primary no-underline mt-0.5"
                  >
                    <span>
                      {hasDistinctName
                        ? `@${participant.login}`
                        : participant.isTeam
                          ? "Langfuse Core Team"
                          : "GitHub Open Source"}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div>
                <div className="font-analog text-[30px] sm:text-[38px] font-medium leading-[112%] tracking-tight text-text-primary">
                  <TextHighlight
                    highlightClassName="inset-y-0 h-full top-0 translate-y-0 rounded-[2px]"
                    className="inline-block px-2.5 py-1 text-text-primary dark:text-surface-bg"
                  >
                    {badge.title}
                  </TextHighlight>
                </div>
                <p className="mt-3 text-[14px] sm:text-[15px] leading-relaxed text-text-secondary max-w-md">
                  {badge.tagline}
                </p>
              </div>
            </div>

            <div
              className={`grid border border-line-structure divide-x divide-line-structure bg-surface-1 ${
                stats.length === 2 ? "grid-cols-2" : "grid-cols-3"
              }`}
            >
              {stats.map((cell) => (
                <div
                  key={cell.label}
                  className={
                    stats.length === 2
                      ? "px-4 py-3.5 flex items-baseline gap-2.5"
                      : "px-3.5 py-3"
                  }
                >
                  <div className="font-analog text-[32px] sm:text-[38px] font-medium leading-none tracking-tight tabular-nums text-text-primary">
                    {cell.value}
                  </div>
                  <div
                    className={
                      stats.length === 2
                        ? "text-[13px] sm:text-[14px] font-medium leading-tight text-text-secondary"
                        : "mt-1.5 text-[12px] font-medium leading-tight text-text-secondary"
                    }
                  >
                    {cell.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-5 p-4 sm:p-5 bg-surface-1/70 flex flex-col justify-between gap-3">
            <div className="flex flex-1 flex-col rounded-[2px] border border-line-structure bg-surface-bg overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-line-structure bg-surface-1/60 px-3 py-2 font-mono text-[12px]">
                <span className="inline-flex items-center gap-1.5 text-text-primary">
                  <span
                    className="h-2 w-2 rounded-full bg-text-code-blue"
                    aria-hidden
                  />
                  Trace
                </span>
                <TextHighlight
                  highlightClassName="inset-y-0 h-full top-0 translate-y-0 rounded-[2px]"
                  className="px-1.5 py-0.5 text-[11px] text-text-primary dark:text-surface-bg"
                >
                  365d
                </TextHighlight>
              </div>
              <div className="flex-1 pt-1">
                <ObservationTree key={participant.login} nodes={treeNodes} />
              </div>
              {extra?.highlightPr ? (
                <a
                  href={extra.highlightPr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block border-t border-line-structure bg-surface-1/60 px-3 py-2 text-[12px] text-text-secondary hover:text-text-primary transition-colors no-underline"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-text-tertiary">
                    <span className="truncate">
                      Featured PR: {extra.highlightPr.repo}#
                      {extra.highlightPr.number}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-text-primary">
                    {extra.highlightPr.title}
                  </div>
                </a>
              ) : (
                <div className="border-t border-line-structure bg-surface-1/60 px-3 py-2 flex items-center justify-between font-mono text-[11px]">
                  <span className="text-text-tertiary">2026</span>
                  <span className="text-text-primary">
                    {participant.prs > 0 ? "Shipped" : "Active"}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-line-structure bg-surface-1/60 px-5 py-2.5 sm:px-6 flex items-center justify-between gap-2 font-mono text-[12px]">
          <span className="text-text-primary">langfuse.com/wrapped</span>
          <span className="text-text-tertiary">Langfuse Open Source</span>
        </div>
      </CornerBox>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="small"
            wrapperClassName="w-auto"
            onClick={handleDownload}
            disabled={downloading}
            icon={<Download className="w-3 h-3" />}
          >
            {downloading ? "Exporting…" : "Download PNG"}
          </Button>
          <Button
            variant="secondary"
            size="small"
            wrapperClassName="w-auto"
            href={`https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            icon={<ExternalLink className="w-3 h-3" />}
          >
            Share on X
          </Button>
        </div>
        <span className="font-mono text-[11px] text-text-tertiary">
          1200 x 630 PNG
        </span>
      </div>
    </div>
  );
}
