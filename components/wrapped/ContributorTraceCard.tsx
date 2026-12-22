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
  accent: "pink" | "amber" | "indigo" | "cyan";
}

function getStandingLabel(
  participant: TraceParticipant,
  extra?: TraceContributorExtra,
): string {
  if (extra?.rank) return `Top #${extra.rank} OSS`;
  if (participant.isTeam) return "Core team";
  return "OSS Contributor";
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
      accent: "pink",
    });
  }
  if (participant.issues > 0) {
    cells.push({
      value: String(participant.issues),
      label: participant.issues === 1 ? "Issue opened" : "Issues opened",
      accent: "amber",
    });
  }
  if (participant.discussions > 0) {
    cells.push({
      value: String(participant.discussions),
      label: participant.discussions === 1 ? "Discussion" : "Discussions",
      accent: "indigo",
    });
  }
  if (participant.repos.length > 0 && cells.length < 3) {
    cells.push({
      value: String(participant.repos.length),
      label: participant.repos.length === 1 ? "Repository" : "Repositories",
      accent: "cyan",
    });
  }
  if (cells.length < 2) {
    if (participant.isTeam) {
      cells.push({ value: "Core", label: "Langfuse team", accent: "indigo" });
    } else if (extra?.rank) {
      cells.push({
        value: `#${extra.rank}`,
        label: "Community rank",
        accent: "indigo",
      });
    } else {
      cells.push({ value: "2026", label: "OSS contributor", accent: "indigo" });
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
  lineWidth = 2,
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

interface CanvasTraceRow {
  label: string;
  meta?: string;
  chip?: string;
  kind: ObservationKind;
  color: string;
  depth: number;
  selected?: boolean;
  barStart?: number;
  barSpan?: number;
}

function drawObservationIcon(
  ctx: CanvasRenderingContext2D,
  kind: ObservationKind,
  cx: number,
  cy: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.65;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "agent") {
    drawRoundedRect(ctx, cx - 5.5, cy - 3.5, 11, 8.5, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3.5);
    ctx.lineTo(cx, cy - 6.2);
    ctx.moveTo(cx - 1.8, cy - 6.2);
    ctx.lineTo(cx + 1.8, cy - 6.2);
    ctx.moveTo(cx - 7, cy + 0.5);
    ctx.lineTo(cx - 5.5, cy + 0.5);
    ctx.moveTo(cx + 5.5, cy + 0.5);
    ctx.lineTo(cx + 7, cy + 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 2.2, cy + 0.6, 0.9, 0, Math.PI * 2);
    ctx.arc(cx + 2.2, cy + 0.6, 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "generation") {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const x1 = cx + Math.cos(a) * 5.8;
      const y1 = cy + Math.sin(a) * 5.8;
      const a2 = a + Math.PI / 4;
      const x2 = cx + Math.cos(a2) * 2.1;
      const y2 = cy + Math.sin(a2) * 2.1;
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (kind === "span") {
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.lineTo(cx + 6, cy);
    ctx.moveTo(cx - 3.5, cy - 2.6);
    ctx.lineTo(cx - 6, cy);
    ctx.lineTo(cx - 3.5, cy + 2.6);
    ctx.moveTo(cx + 3.5, cy - 2.6);
    ctx.lineTo(cx + 6, cy);
    ctx.lineTo(cx + 3.5, cy + 2.6);
    ctx.stroke();
  } else if (kind === "tool") {
    ctx.beginPath();
    ctx.moveTo(cx - 4.8, cy + 4.8);
    ctx.lineTo(cx + 1.2, cy - 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 2.8, cy - 2.8, 3.1, 0.35 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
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

  // Always export in Langfuse's high-contrast dark obsidian + highlighter-yellow
  // palette so shared cards pop on both light and dark social feeds.
  const canvasBackdrop = "#0b0b09";
  const cardBg = "#141411";
  const headerBg = "#181814";
  const panelBg = "#10100d";
  const surfaceElevated = "#1b1b17";
  const surfaceRowActive = "#22221d";
  const borderColor = "#2c2c27";
  const borderStrong = "#3f3f38";
  const bracketWarm = "#b8b6a0";
  const textPrimary = "#f2f2ee";
  const textSecondary = "#b8b8b0";
  const textTertiary = "#7e7e76";
  const highlightYellow = "#fbff7a";
  const highlightInk = "#11110f";
  const colorAgent = "#7b8ff8";
  const colorGen = "#e86b9a";
  const colorSpan = "#6ab8cc";
  const colorTool = "#e8935a";
  const colorEmerald = "#4ade80";

  const accentColorMap: Record<StatCell["accent"], string> = {
    pink: colorGen,
    amber: colorTool,
    indigo: colorAgent,
    cyan: colorSpan,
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

  // Deep obsidian backdrop + crisp technical blueprint grid
  ctx.fillStyle = canvasBackdrop;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(242, 242, 238, 0.04)";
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

  // Outer card frame dimensions
  const pad = 26;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  const headerH = 60;
  const footerH = 44;
  const bodyY = cardY + headerH;
  const bodyH = cardH - headerH - footerH;
  const splitX = cardX + 634;

  // Card base + subtle deep elevation
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = cardBg;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  // Subtle dual ambient radial spotlights clipped to the card body
  ctx.save();
  ctx.beginPath();
  ctx.rect(cardX, bodyY, cardW, bodyH);
  ctx.clip();

  const yellowAura = ctx.createRadialGradient(
    cardX + 190,
    bodyY + 170,
    10,
    cardX + 190,
    bodyY + 170,
    360,
  );
  yellowAura.addColorStop(0, "rgba(251, 255, 122, 0.09)");
  yellowAura.addColorStop(0.55, "rgba(251, 255, 122, 0.025)");
  yellowAura.addColorStop(1, "rgba(251, 255, 122, 0)");
  ctx.fillStyle = yellowAura;
  ctx.fillRect(cardX, bodyY, splitX - cardX, bodyH);

  // Right column recessed dark telemetry panel + subtle violet glow + dot matrix
  ctx.fillStyle = panelBg;
  ctx.fillRect(splitX, bodyY, cardX + cardW - splitX, bodyH);

  const traceAura = ctx.createRadialGradient(
    splitX + (cardX + cardW - splitX) * 0.62,
    bodyY + bodyH * 0.35,
    10,
    splitX + (cardX + cardW - splitX) * 0.62,
    bodyY + bodyH * 0.35,
    310,
  );
  traceAura.addColorStop(0, "rgba(123, 143, 248, 0.14)");
  traceAura.addColorStop(0.55, "rgba(232, 107, 154, 0.045)");
  traceAura.addColorStop(1, "rgba(123, 143, 248, 0)");
  ctx.fillStyle = traceAura;
  ctx.fillRect(splitX, bodyY, cardX + cardW - splitX, bodyH);

  ctx.fillStyle = "rgba(242, 242, 238, 0.055)";
  for (let dx = splitX + 16; dx < cardX + cardW; dx += 18) {
    for (let dy = bodyY + 16; dy < bodyY + bodyH; dy += 18) {
      ctx.fillRect(dx, dy, 1.25, 1.25);
    }
  }
  ctx.restore();

  // Header & footer band fills
  ctx.fillStyle = headerBg;
  ctx.fillRect(cardX, cardY, cardW, headerH);
  ctx.fillStyle = headerBg;
  ctx.fillRect(cardX, bodyY + bodyH, cardW, footerH);

  // Structural borders & internal dividers
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1);

  ctx.beginPath();
  ctx.moveTo(cardX, bodyY + 0.5);
  ctx.lineTo(cardX + cardW, bodyY + 0.5);
  ctx.moveTo(cardX, bodyY + bodyH + 0.5);
  ctx.lineTo(cardX + cardW, bodyY + bodyH + 0.5);
  ctx.moveTo(splitX + 0.5, bodyY);
  ctx.lineTo(splitX + 0.5, bodyY + bodyH);
  ctx.stroke();

  // Signature electric-yellow corner brackets on outer card frame
  drawCornerBrackets(
    ctx,
    cardX,
    cardY,
    cardW,
    cardH,
    16,
    highlightYellow,
    2.25,
  );

  // Header strip: White Langfuse logo + highlighter WRAPPED 2026 badge + standing pill
  try {
    const logo = await loadImage("/langfuse_logo_white.svg");
    const logoH = 24;
    const logoW = (logo.width / logo.height) * logoH;
    ctx.drawImage(
      logo,
      cardX + 30,
      cardY + (headerH - logoH) / 2,
      logoW,
      logoH,
    );

    const sepX = cardX + 30 + logoW + 16;
    ctx.strokeStyle = borderStrong;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(sepX, cardY + 20);
    ctx.lineTo(sepX, cardY + headerH - 20);
    ctx.stroke();

    const wrappedText = "Wrapped 2026";
    ctx.font = `600 12px ${monoFont}`;
    const wrappedW = ctx.measureText(wrappedText).width + 16;
    const wrappedH = 22;
    const wrappedX = sepX + 16;
    const wrappedY = cardY + (headerH - wrappedH) / 2;
    ctx.fillStyle = highlightYellow;
    drawRoundedRect(ctx, wrappedX, wrappedY, wrappedW, wrappedH, 2.5);
    ctx.fill();
    ctx.fillStyle = highlightInk;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(
      wrappedText,
      wrappedX + wrappedW / 2,
      wrappedY + wrappedH / 2 + 0.5,
    );
  } catch {
    ctx.fillStyle = textPrimary;
    ctx.font = `500 20px ${analogFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText("Langfuse Wrapped 2026", cardX + 30, cardY + headerH / 2);
  }

  // Right header standing badge with status dot
  const isHighlightedStanding = Boolean(extra?.rank) || participant.isTeam;
  ctx.font = `500 12px ${monoFont}`;
  const pillTextW = ctx.measureText(standing).width;
  const pillW = pillTextW + 34;
  const pillH = 28;
  const pillX = cardX + cardW - 30 - pillW;
  const pillY = cardY + (headerH - pillH) / 2;

  ctx.fillStyle = surfaceElevated;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 3);
  ctx.fill();
  ctx.strokeStyle = isHighlightedStanding
    ? "rgba(251, 255, 122, 0.45)"
    : borderStrong;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = isHighlightedStanding ? highlightYellow : colorEmerald;
  ctx.beginPath();
  ctx.arc(pillX + 14, pillY + pillH / 2, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = textPrimary;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(standing, pillX + 24, pillY + pillH / 2 + 0.5);

  // Left column: Identity row
  const leftX = cardX + 36;
  const leftInnerW = splitX - cardX - 72;
  const avatarR = 38;
  const avatarCx = leftX + avatarR;
  const avatarCy = bodyY + 66;

  // Soft halo behind avatar
  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 6, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(251, 255, 122, 0.1)";
  ctx.fill();
  ctx.restore();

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
    ctx.fillStyle = surfaceElevated;
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = textPrimary;
    ctx.font = `500 24px ${analogFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(name), avatarCx, avatarCy + 1);
  }

  // Crisp double ring around avatar (dark gap + highlighter-yellow rim)
  ctx.strokeStyle = cardBg;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 1.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(251, 255, 122, 0.7)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 3.5, 0, Math.PI * 2);
  ctx.stroke();

  const nameX = leftX + avatarR * 2 + 22;
  const nameMaxW = leftInnerW - avatarR * 2 - 22;
  const primaryIdentity = hasDistinctName ? name : `@${participant.login}`;
  const secondaryIdentity = hasDistinctName
    ? `@${participant.login}`
    : participant.isTeam
      ? "Langfuse Core Team"
      : "GitHub Open Source";

  ctx.fillStyle = textPrimary;
  ctx.font = `500 31px ${analogFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(
    truncateText(ctx, primaryIdentity, nameMaxW),
    nameX,
    avatarCy - 3,
  );

  ctx.fillStyle = textTertiary;
  ctx.font = `400 15px ${monoFont}`;
  ctx.fillText(
    truncateText(ctx, secondaryIdentity, nameMaxW),
    nameX,
    avatarCy + 23,
  );

  // Archetype hero title on bold electric highlighter marker
  const titleY = bodyY + 194;
  const hlPadX = 11;
  let titleSize = 52;
  ctx.font = `500 ${titleSize}px ${analogFont}`;
  while (
    ctx.measureText(badge.title).width + hlPadX * 2 > leftInnerW &&
    titleSize > 30
  ) {
    titleSize -= 2;
    ctx.font = `500 ${titleSize}px ${analogFont}`;
  }
  const titleMetrics = ctx.measureText(badge.title);
  const hlH = titleSize * 1.02;
  const hlY = titleY - titleSize * 0.8;

  ctx.fillStyle = highlightYellow;
  drawRoundedRect(ctx, leftX, hlY, titleMetrics.width + hlPadX * 2, hlH, 3);
  ctx.fill();

  ctx.fillStyle = highlightInk;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(badge.title, leftX + hlPadX, titleY);

  // Tagline beneath archetype
  ctx.fillStyle = textSecondary;
  ctx.font = `400 18.5px ${sansFont}`;
  const taglineLines = wrapLines(ctx, badge.tagline, leftInnerW, 2);
  taglineLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, titleY + 46 + idx * 27);
  });

  // Bottom architectural stat strip on left column
  const stripH = 122;
  const stripY = bodyY + bodyH - 30 - stripH;

  ctx.fillStyle = textTertiary;
  ctx.font = `500 12px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("2026 contributions", leftX, stripY - 12);

  ctx.fillStyle = surfaceElevated;
  ctx.fillRect(leftX, stripY, leftInnerW, stripH);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(leftX + 0.5, stripY + 0.5, leftInnerW - 1, stripH - 1);

  const cellW = leftInnerW / stats.length;
  stats.forEach((cell, idx) => {
    const cx = leftX + idx * cellW;
    if (idx > 0) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx + 0.5, stripY);
      ctx.lineTo(cx + 0.5, stripY + stripH);
      ctx.stroke();
    }

    // Crisp colored observation top accent bar inside each stat cell
    ctx.fillStyle = accentColorMap[cell.accent];
    ctx.fillRect(cx + 20, stripY + 14, 24, 3);

    ctx.fillStyle = textPrimary;
    ctx.font = `600 46px ${sansFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(cell.value, cx + 20, stripY + 72);

    ctx.fillStyle = textSecondary;
    ctx.font = `400 13.5px ${sansFont}`;
    ctx.fillText(
      truncateText(ctx, cell.label, cellW - 32),
      cx + 20,
      stripY + 100,
    );
  });
  drawCornerBrackets(
    ctx,
    leftX,
    stripY,
    leftInnerW,
    stripH,
    9,
    bracketWarm,
    1.75,
  );

  // Right column: Full-height dark Langfuse Trace Inspector panel
  const rightPad = 22;
  const panelX = splitX + rightPad;
  const panelY = bodyY + rightPad;
  const panelW = cardX + cardW - splitX - rightPad * 2;
  const panelH = bodyH - rightPad * 2;

  ctx.fillStyle = "#161613";
  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 3);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  drawCornerBrackets(ctx, panelX, panelY, panelW, panelH, 9, borderStrong, 1.5);

  // Inspector header bar
  const inspectorBarH = 38;
  ctx.fillStyle = "#1c1c18";
  ctx.fillRect(panelX + 1, panelY + 1, panelW - 2, inspectorBarH - 1);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX, panelY + inspectorBarH + 0.5);
  ctx.lineTo(panelX + panelW, panelY + inspectorBarH + 0.5);
  ctx.stroke();

  // Glowing live status dot + Trace title
  ctx.fillStyle = "rgba(74, 222, 128, 0.22)";
  ctx.beginPath();
  ctx.arc(panelX + 18, panelY + inspectorBarH / 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colorEmerald;
  ctx.beginPath();
  ctx.arc(panelX + 18, panelY + inspectorBarH / 2, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = textPrimary;
  ctx.font = `500 12px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Trace", panelX + 31, panelY + inspectorBarH / 2 + 0.5);

  ctx.fillStyle = textTertiary;
  ctx.font = `400 11px ${monoFont}`;
  ctx.fillText("2026-oss", panelX + 74, panelY + inspectorBarH / 2 + 0.5);

  // Duration chip on right of header
  const durLabel = "365d";
  ctx.font = `500 11px ${monoFont}`;
  const durW = ctx.measureText(durLabel).width + 14;
  const durH = 20;
  const durX = panelX + panelW - 12 - durW;
  const durY = panelY + (inspectorBarH - durH) / 2;
  ctx.fillStyle = "#242420";
  drawRoundedRect(ctx, durX, durY, durW, durH, 2.5);
  ctx.fill();
  ctx.fillStyle = textSecondary;
  ctx.textAlign = "center";
  ctx.fillText(durLabel, durX + durW / 2, durY + durH / 2 + 0.5);

  // Build trace rows with staggered waterfall offsets
  const totalUnits = Math.max(
    participant.prs + participant.issues + participant.discussions,
    1,
  );
  const traceRows: CanvasTraceRow[] = [
    {
      label: `@${participant.login}`,
      meta: "2026",
      chip: participant.isTeam ? "team: core" : undefined,
      kind: "agent",
      color: colorAgent,
      depth: 0,
      selected: true,
      barStart: 0,
      barSpan: 1,
    },
  ];
  if (participant.prs > 0) {
    traceRows.push({
      label: "merged-prs",
      meta: `${participant.prs} ${participant.prs === 1 ? "PR" : "PRs"}`,
      chip: extra?.highlightPr
        ? `${extra.highlightPr.repo}#${extra.highlightPr.number}`
        : undefined,
      kind: "generation",
      color: colorGen,
      depth: 1,
      barStart: 0.08,
      barSpan: Math.min(0.86, Math.max(0.38, participant.prs / totalUnits)),
    });
  }
  if (participant.issues > 0) {
    traceRows.push({
      label: "issues-opened",
      meta: `${participant.issues} ${participant.issues === 1 ? "issue" : "issues"}`,
      kind: "tool",
      color: colorTool,
      depth: 1,
      barStart: 0.22,
      barSpan: Math.min(0.7, Math.max(0.28, participant.issues / totalUnits)),
    });
  }
  if (participant.discussions > 0) {
    traceRows.push({
      label: "discussions",
      meta: `${participant.discussions} ${participant.discussions === 1 ? "thread" : "threads"}`,
      kind: "event",
      color: colorAgent,
      depth: 1,
      barStart: 0.34,
      barSpan: Math.min(
        0.6,
        Math.max(0.24, participant.discussions / totalUnits),
      ),
    });
  }
  if (participant.repos.length > 0) {
    traceRows.push({
      label: "repositories",
      meta: `${participant.repos.length} ${participant.repos.length === 1 ? "repo" : "repos"}`,
      kind: "span",
      color: colorSpan,
      depth: 1,
      barStart: 0.16,
      barSpan: Math.min(0.8, Math.max(0.36, participant.repos.length / 8)),
    });
    const shownRepos =
      participant.repos.length <= 3
        ? participant.repos
        : participant.repos.slice(0, 2);
    shownRepos.forEach((repo, rIdx) => {
      traceRows.push({
        label: repo,
        kind: "tool",
        color: colorTool,
        depth: 2,
        barStart: Math.min(0.55, 0.26 + rIdx * 0.14),
        barSpan: 0.32,
      });
    });
    if (participant.repos.length > 3) {
      traceRows.push({
        label: `+${participant.repos.length - 2} more`,
        kind: "event",
        color: textTertiary,
        depth: 2,
      });
    }
  } else {
    traceRows.push({
      label: "langfuse-community",
      meta: "2026",
      kind: "span",
      color: colorSpan,
      depth: 1,
      barStart: 0.15,
      barSpan: 0.65,
    });
  }

  // Reserve bottom footer block inside the right trace panel so the full height is balanced
  const bottomBlockH = extra?.highlightPr ? 80 : 84;
  const bottomBlockY = panelY + panelH - bottomBlockH;
  const availableTreeH = bottomBlockY - (panelY + inspectorBarH) - 8;

  const rowHeights = traceRows.map((row) => (row.meta || row.chip ? 46 : 30));
  let fittedRowsCount = 0;
  let fittedRowsH = 0;
  for (let i = 0; i < rowHeights.length; i++) {
    if (fittedRowsH + rowHeights[i] <= availableTreeH) {
      fittedRowsH += rowHeights[i];
      fittedRowsCount++;
    } else {
      break;
    }
  }

  let rowY = panelY + inspectorBarH + 5;
  const barW = 78;
  const barX = panelX + panelW - 14 - barW;

  traceRows.slice(0, fittedRowsCount).forEach((row, index) => {
    const rowH = rowHeights[index];

    if (row.selected) {
      ctx.fillStyle = surfaceRowActive;
      ctx.fillRect(panelX + 8, rowY, panelW - 16, rowH - 2);
      ctx.fillStyle = highlightYellow;
      ctx.fillRect(panelX + 8, rowY, 2.5, rowH - 2);
    }

    // Guide rails for nested rows
    const baseLeft = panelX + 20;
    const indentStep = 22;
    if (row.depth > 0) {
      ctx.strokeStyle = borderStrong;
      ctx.lineWidth = 1.25;
      for (let level = 0; level < row.depth; level++) {
        const railX = baseLeft + level * indentStep + 6;
        let continues = false;
        for (let next = index + 1; next < fittedRowsCount; next++) {
          if (traceRows[next].depth <= level) break;
          if (traceRows[next].depth === level + 1) {
            continues = true;
            break;
          }
        }
        if (level < row.depth - 1) {
          if (continues) {
            ctx.beginPath();
            ctx.moveTo(railX, rowY);
            ctx.lineTo(railX, rowY + rowH);
            ctx.stroke();
          }
        } else {
          const elbowY = rowY + 15;
          ctx.beginPath();
          ctx.moveTo(railX, rowY);
          ctx.lineTo(railX, elbowY - 5);
          ctx.quadraticCurveTo(railX, elbowY, railX + 5, elbowY);
          ctx.lineTo(railX + 13, elbowY);
          ctx.stroke();
          if (continues) {
            ctx.beginPath();
            ctx.moveTo(railX, elbowY - 2);
            ctx.lineTo(railX, rowY + rowH);
            ctx.stroke();
          }
        }
      }
    }

    const iconX = baseLeft + row.depth * indentStep + 6;
    const iconY = rowY + 15;
    drawObservationIcon(ctx, row.kind, iconX, iconY, row.color);

    // Waterfall timeline bar on right
    const hasWaterfall =
      typeof row.barStart === "number" && typeof row.barSpan === "number";
    if (
      hasWaterfall &&
      row.barStart !== undefined &&
      row.barSpan !== undefined
    ) {
      ctx.fillStyle = "rgba(242, 242, 238, 0.07)";
      drawRoundedRect(ctx, barX, iconY - 3, barW, 6, 2);
      ctx.fill();

      const segX = barX + barW * row.barStart;
      const segW = Math.max(10, barW * row.barSpan);
      ctx.fillStyle = row.color;
      ctx.globalAlpha = row.selected ? 0.9 : 0.82;
      drawRoundedRect(
        ctx,
        segX,
        iconY - 3,
        Math.min(segW, barX + barW - segX),
        6,
        2,
      );
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const textX = iconX + 15;
    const rightReserve = hasWaterfall ? barW + 24 : 16;
    const maxTextW = panelX + panelW - textX - rightReserve;
    ctx.fillStyle = row.selected ? textPrimary : "#dfdfd9";
    ctx.font = `${row.selected ? 500 : 400} 13.5px ${sansFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateText(ctx, row.label, maxTextW), textX, iconY + 0.5);

    if (row.meta || row.chip) {
      let curX = textX;
      const metaY = rowY + 33;
      if (row.meta) {
        ctx.fillStyle = textTertiary;
        ctx.font = `400 11.5px ${monoFont}`;
        ctx.fillText(row.meta, curX, metaY);
        curX += ctx.measureText(row.meta).width + 10;
      }
      if (row.chip && curX + 40 < panelX + panelW - 14) {
        ctx.font = `400 11px ${monoFont}`;
        const chipLabel = truncateText(
          ctx,
          row.chip,
          panelX + panelW - curX - 28,
        );
        const chipW = ctx.measureText(chipLabel).width + 14;
        ctx.fillStyle = "rgba(242, 242, 238, 0.09)";
        drawRoundedRect(ctx, curX, metaY - 9.5, chipW, 19, 3);
        ctx.fill();
        ctx.fillStyle = textPrimary;
        ctx.fillText(chipLabel, curX + 7, metaY + 0.5);
      }
    }

    rowY += rowH;
  });

  // Pinned bottom block inside right trace inspector
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX, bottomBlockY + 0.5);
  ctx.lineTo(panelX + panelW, bottomBlockY + 0.5);
  ctx.stroke();

  ctx.fillStyle = "#1a1a16";
  ctx.fillRect(panelX + 1, bottomBlockY + 1, panelW - 2, bottomBlockH - 2);

  if (extra?.highlightPr) {
    // Featured PR callout with highlighter-yellow accent stripe
    ctx.fillStyle = highlightYellow;
    ctx.fillRect(panelX + 14, bottomBlockY + 16, 3, bottomBlockH - 32);

    ctx.fillStyle = textTertiary;
    ctx.font = `500 11px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(
      `Featured PR: ${extra.highlightPr.repo}#${extra.highlightPr.number}`,
      panelX + 26,
      bottomBlockY + 30,
    );

    ctx.fillStyle = textPrimary;
    ctx.font = `400 13.5px ${sansFont}`;
    const prLines = wrapLines(ctx, extra.highlightPr.title, panelW - 42, 2);
    prLines.forEach((line, idx) => {
      ctx.fillText(line, panelX + 26, bottomBlockY + 52 + idx * 18);
    });
  } else {
    // 2026 Trace Span Ruler + Shipped Status (keeps 1-PR cards rich and balanced)
    ctx.fillStyle = textTertiary;
    ctx.font = `500 11.5px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("2026 timeline", panelX + 16, bottomBlockY + 26);

    const statusText = participant.prs > 0 ? "Shipped" : "Active";
    ctx.font = `600 10.5px ${monoFont}`;
    const stW = ctx.measureText(statusText).width + 14;
    const stX = panelX + panelW - 16 - stW;
    const stY = bottomBlockY + 14;
    ctx.fillStyle = "rgba(74, 222, 128, 0.14)";
    drawRoundedRect(ctx, stX, stY, stW, 18, 2.5);
    ctx.fill();
    ctx.fillStyle = colorEmerald;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(statusText, stX + stW / 2, stY + 9.5);

    // Ruler track + glowing colored telemetry bars
    const trackX = panelX + 16;
    const trackY = bottomBlockY + 42;
    const trackW = panelW - 32;
    ctx.fillStyle = "#252520";
    drawRoundedRect(ctx, trackX, trackY, trackW, 8, 3);
    ctx.fill();

    // Colored span segments representing the contributor's 2026 footprint
    const segments = [
      { start: 0.04, span: 0.34, color: colorAgent },
      { start: 0.42, span: 0.28, color: colorGen },
      { start: 0.74, span: 0.22, color: colorSpan },
    ];
    segments.forEach((seg) => {
      ctx.fillStyle = seg.color;
      ctx.globalAlpha = 0.85;
      drawRoundedRect(
        ctx,
        trackX + trackW * seg.start,
        trackY,
        trackW * seg.span,
        8,
        3,
      );
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.fillStyle = textTertiary;
    ctx.font = `400 10.5px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Jan 2026", trackX, bottomBlockY + 69);
    ctx.textAlign = "right";
    ctx.fillText("Dec 2026", trackX + trackW, bottomBlockY + 69);
  }

  // Footer strip
  const footerCenterY = bodyY + bodyH + footerH / 2 + 1;
  ctx.fillStyle = highlightYellow;
  ctx.font = `500 13px ${monoFont}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("langfuse.com/wrapped", cardX + 30, footerCenterY);

  ctx.fillStyle = textTertiary;
  ctx.font = `400 12.5px ${monoFont}`;
  ctx.textAlign = "right";
  ctx.fillText("Langfuse Open Source", cardX + cardW - 30, footerCenterY);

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

// Scoped dark semantic design tokens matching `:root[class~="dark"]` in style.css
// (sets both raw `--*` and Tailwind v4 `--color-*` vars because `@theme` resolves
// `--color-*` on `:root` before inheritance) so the live preview matches the dark PNG.
const DARK_CARD_TOKENS = {
  "--surface-bg": "#141411",
  "--color-surface-bg": "#141411",
  "--surface-1": "#1b1b17",
  "--color-surface-1": "#1b1b17",
  "--surface-2": "#242420",
  "--color-surface-2": "#242420",
  "--surface-code": "#10100d",
  "--color-surface-code": "#10100d",
  "--surface-button-grey": "#ffffff1a",
  "--color-surface-button-grey": "#ffffff1a",
  "--line-structure": "#2c2c27",
  "--color-line-structure": "#2c2c27",
  "--line-cta": "#fbff7a",
  "--color-line-cta": "#fbff7a",
  "--text-primary": "#f2f2ee",
  "--color-text-primary": "#f2f2ee",
  "--text-secondary": "#b8b8b0",
  "--color-text-secondary": "#b8b8b0",
  "--text-tertiary": "#7e7e76",
  "--color-text-tertiary": "#7e7e76",
  "--text-links": "#7b8ff8",
  "--color-text-links": "#7b8ff8",
  "--text-code-pink": "#e86b9a",
  "--color-text-code-pink": "#e86b9a",
  "--text-code-blue": "#6ab8cc",
  "--color-text-code-blue": "#6ab8cc",
  "--text-code-orange": "#e8935a",
  "--color-text-code-orange": "#e8935a",
} as React.CSSProperties;

const STAT_ACCENT_CLASS: Record<StatCell["accent"], string> = {
  pink: "bg-text-code-pink",
  amber: "bg-text-code-orange",
  indigo: "bg-text-links",
  cyan: "bg-text-code-blue",
};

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
      <div style={DARK_CARD_TOKENS}>
        <CornerBox className="overflow-hidden bg-surface-bg text-text-primary">
          <div className="border-b border-line-structure bg-surface-1/80 px-5 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/langfuse_logo_white.svg"
                alt="Langfuse"
                className="h-5 w-auto"
              />
              <span className="h-3.5 w-px bg-line-structure" aria-hidden />
              <TextHighlight
                highlightClassName="inset-y-0 h-full top-0 translate-y-0 rounded-[2px]"
                className="px-1.5 py-0.5 font-mono text-[11px] font-semibold text-surface-bg"
              >
                Wrapped 2026
              </TextHighlight>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-line-structure bg-surface-2 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-text-primary">
              <span
                className="h-1.5 w-1.5 rounded-full bg-text-links"
                aria-hidden
              />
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
                      className="h-14 w-14 shrink-0 rounded-full object-cover border border-line-cta bg-surface-1"
                    />
                  ) : (
                    <span className="h-14 w-14 shrink-0 rounded-full border border-line-cta bg-surface-1 flex items-center justify-center font-analog text-[16px] font-medium text-text-primary">
                      {getInitials(name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="font-analog text-[21px] sm:text-[23px] font-medium leading-tight text-text-primary truncate">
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
                  <div className="font-analog text-[26px] sm:text-[32px] font-medium leading-[118%] tracking-tight text-text-primary">
                    <TextHighlight
                      highlightClassName="inset-y-0 h-full top-0 translate-y-0 rounded-[2px]"
                      className="inline-block px-2 py-0.5 text-surface-bg"
                    >
                      {badge.title}
                    </TextHighlight>
                  </div>
                  <p className="mt-3 text-[13px] sm:text-[14px] leading-relaxed text-text-secondary max-w-md">
                    {badge.tagline}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-1.5 font-mono text-[11px] text-text-tertiary">
                  2026 contributions
                </div>
                <div
                  className={`grid border border-line-structure divide-x divide-line-structure bg-surface-1 ${
                    stats.length === 2 ? "grid-cols-2" : "grid-cols-3"
                  }`}
                >
                  {stats.map((cell) => (
                    <div
                      key={cell.label}
                      className="px-3 py-3 sm:px-4 sm:py-3.5"
                    >
                      <span
                        className={`mb-2 block h-0.5 w-5 ${STAT_ACCENT_CLASS[cell.accent]}`}
                        aria-hidden
                      />
                      <div className="font-sans text-[24px] sm:text-[30px] font-semibold leading-none tracking-tight tabular-nums text-text-primary">
                        {cell.value}
                      </div>
                      <div className="mt-1.5 text-[11px] sm:text-[12px] leading-tight text-text-secondary">
                        {cell.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-5 p-4 sm:p-5 bg-surface-code flex flex-col justify-between gap-3">
              <div className="flex flex-1 flex-col rounded-[2px] border border-line-structure bg-surface-bg overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-line-structure bg-surface-1 px-3 py-1.5 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-text-primary">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-text-code-blue"
                      aria-hidden
                    />
                    Trace
                    <span className="text-text-tertiary">2026-oss</span>
                  </span>
                  <span className="rounded-[2px] bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-text-secondary">
                    365d
                  </span>
                </div>
                <div className="flex-1 pt-1">
                  <ObservationTree key={participant.login} nodes={treeNodes} />
                </div>
                {extra?.highlightPr ? (
                  <a
                    href={extra.highlightPr.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block border-t border-line-structure bg-surface-1/80 px-3 py-2 text-[12px] text-text-secondary hover:text-text-primary transition-colors no-underline"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] text-text-tertiary">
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
                  <div className="border-t border-line-structure bg-surface-1/80 px-3 py-2">
                    <div className="flex items-center justify-between font-mono text-[10px] text-text-tertiary">
                      <span>Jan 2026</span>
                      <span>Dec 2026</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-line-structure bg-surface-1/80 px-5 py-2 sm:px-6 flex items-center justify-between gap-2 font-mono text-[11px]">
            <span className="text-text-primary">langfuse.com/wrapped</span>
            <span className="text-text-tertiary">Langfuse Open Source</span>
          </div>
        </CornerBox>
      </div>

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
