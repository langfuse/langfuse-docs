"use client";

import { useState } from "react";
import { Check, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CornerBox } from "@/components/ui/corner-box";
import { TextHighlight } from "@/components/ui/text-highlight";
import { ObservationIcon, type ObservationKind } from "./ObservationTree";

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

type TraceBarVariant = "root" | "highlight" | "muted";

interface TraceWaterfallRow {
  id: string;
  label: string;
  count?: string;
  kind: ObservationKind;
  depth: number;
  barVariant: TraceBarVariant;
  barStart: number;
  barSpan: number;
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

function buildTraceWaterfallRows(
  participant: TraceParticipant,
): TraceWaterfallRow[] {
  const totalUnits = Math.max(
    participant.prs + participant.issues + participant.discussions,
    1,
  );
  const rows: TraceWaterfallRow[] = [
    {
      id: "root",
      label: `@${participant.login}`,
      kind: "agent",
      depth: 0,
      barVariant: "root",
      barStart: 0,
      barSpan: 1,
    },
  ];

  let hasHighlight = false;

  if (participant.prs > 0) {
    rows.push({
      id: "prs",
      label: "merged-prs",
      count: `${participant.prs} ${participant.prs === 1 ? "PR" : "PRs"}`,
      kind: "generation",
      depth: 1,
      barVariant: "highlight",
      barStart: 0.08,
      barSpan: Math.min(0.84, Math.max(0.56, participant.prs / totalUnits)),
    });
    hasHighlight = true;
  }

  if (participant.issues > 0) {
    rows.push({
      id: "issues",
      label: "issues-opened",
      count: String(participant.issues),
      kind: "tool",
      depth: 1,
      barVariant: hasHighlight ? "muted" : "highlight",
      barStart: 0.2,
      barSpan: Math.min(0.68, Math.max(0.32, participant.issues / totalUnits)),
    });
    hasHighlight = true;
  }

  if (participant.discussions > 0 && rows.length < 4) {
    rows.push({
      id: "discussions",
      label: "discussions",
      count: String(participant.discussions),
      kind: "event",
      depth: 1,
      barVariant: hasHighlight ? "muted" : "highlight",
      barStart: 0.3,
      barSpan: Math.min(
        0.58,
        Math.max(0.28, participant.discussions / totalUnits),
      ),
    });
    hasHighlight = true;
  }

  if (participant.repos.length > 0) {
    rows.push({
      id: "repos",
      label: "repositories",
      count: String(participant.repos.length),
      kind: "span",
      depth: 1,
      barVariant: hasHighlight ? "muted" : "highlight",
      barStart: 0.16,
      barSpan: Math.min(0.74, Math.max(0.44, participant.repos.length / 6)),
    });
    hasHighlight = true;

    const primaryRepo = participant.repos[0];
    const repoSuffix =
      participant.repos.length > 1
        ? `+${participant.repos.length - 1} more`
        : undefined;
    rows.push({
      id: `repo-${primaryRepo}`,
      label: primaryRepo,
      count: repoSuffix,
      kind: "tool",
      depth: 2,
      barVariant: "muted",
      barStart: 0.24,
      barSpan: 0.48,
    });
  } else {
    rows.push({
      id: "community",
      label: "langfuse-community",
      count: "2026",
      kind: "span",
      depth: 1,
      barVariant: hasHighlight ? "muted" : "highlight",
      barStart: 0.16,
      barSpan: 0.64,
    });
  }

  return rows.slice(0, 5);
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
    if (lines.length === maxLines - 1) {
      current = candidate;
    } else if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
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
  lineWidth = 1.25,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "square";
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
  ctx.restore();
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

function drawDiagonalStripes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  spacing = 7,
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

function drawCheckmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy + 0.5);
  ctx.lineTo(cx - 1.5, cy + 4);
  ctx.lineTo(cx + 5.5, cy - 3.5);
  ctx.stroke();
  ctx.restore();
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

function getObservationIconColor(kind: ObservationKind): string {
  switch (kind) {
    case "agent":
      return "#4f39f6";
    case "generation":
      return "#d05376";
    case "span":
      return "#438aa5";
    case "tool":
      return "#c17e2e";
    default:
      return "#6b6b66";
  }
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

  // Langfuse light design-system palette (matches style.css Figma light tokens)
  const surfaceMat = "#edede8"; // --surface-1
  const surfaceBg = "#f6f6f3"; // --surface-bg
  const surface1 = "#edede8"; // --surface-1
  const surface2 = "#e5e5e1"; // --surface-2
  const lineStructure = "#cfcfc9"; // --line-structure
  const lineSoft = "#e2e2dc";
  const lineCta = "#404039"; // --line-cta
  const textPrimary = "#222220"; // --text-primary
  const textSecondary = "#3d3d38"; // --text-secondary
  const textTertiary = "#6b6b66"; // --text-tertiary
  const highlightYellow = "#fbff7a";
  const yellowBorder = "rgba(64, 64, 57, 0.22)";
  const highlightBarBorder = "#737364";
  const barMuted = "#63635d";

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

  // Clean architectural mat
  ctx.fillStyle = surfaceMat;
  ctx.fillRect(0, 0, width, height);

  // Main CornerBox card geometry
  const pad = 24;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2; // 1152
  const cardH = height - pad * 2; // 582
  const headerH = 66;
  const footerH = 54;
  const bodyY = cardY + headerH;
  const bodyH = cardH - headerH - footerH; // 462
  const splitX = cardX + 686;
  const leftW = splitX - cardX; // 686
  const rightW = cardX + cardW - splitX; // 466

  // Unified light paper surface across both columns
  ctx.fillStyle = surfaceBg;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Signature Langfuse diagonal stripes inside left footer band
  drawDiagonalStripes(
    ctx,
    cardX,
    bodyY + bodyH,
    leftW,
    footerH,
    "rgba(108, 103, 96, 0.14)",
    7,
  );

  // Crisp 1px structural dividers
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1;
  ctx.strokeRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1);

  ctx.beginPath();
  // Full-height column divider
  ctx.moveTo(splitX + 0.5, cardY);
  ctx.lineTo(splitX + 0.5, cardY + cardH);
  // Header bottom hairline
  ctx.moveTo(cardX, bodyY + 0.5);
  ctx.lineTo(cardX + cardW, bodyY + 0.5);
  // Footer top hairline
  ctx.moveTo(cardX, bodyY + bodyH + 0.5);
  ctx.lineTo(cardX + cardW, bodyY + bodyH + 0.5);
  ctx.stroke();

  // Delicate 1px Figma-style corner brackets flush on outer card corners
  drawCornerBrackets(
    ctx,
    cardX + 0.5,
    cardY + 0.5,
    cardW - 1,
    cardH - 1,
    10,
    lineCta,
    1.25,
  );

  // ── LEFT HEADER: Langfuse wordmark + Wrapped 2026 yellow pill + standing pill ──
  const leftPad = 30;
  try {
    const logo = await loadImage("/langfuse_logo.svg");
    const logoH = 26;
    const logoW = (logo.width / logo.height) * logoH;
    ctx.drawImage(
      logo,
      cardX + leftPad,
      cardY + (headerH - logoH) / 2,
      logoW,
      logoH,
    );

    const sepX = cardX + leftPad + logoW + 16;
    ctx.strokeStyle = lineSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sepX + 0.5, cardY + 21);
    ctx.lineTo(sepX + 0.5, cardY + headerH - 21);
    ctx.stroke();

    const wrappedText = "Wrapped 2026";
    ctx.font = `500 17px ${monoFont}`;
    const wrappedW = ctx.measureText(wrappedText).width + 26;
    const wrappedH = 30;
    const wrappedX = sepX + 16;
    const wrappedY = cardY + (headerH - wrappedH) / 2;
    ctx.fillStyle = highlightYellow;
    drawRoundedRect(ctx, wrappedX, wrappedY, wrappedW, wrappedH, wrappedH / 2);
    ctx.fill();
    ctx.strokeStyle = yellowBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = textPrimary;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      wrappedText,
      wrappedX + wrappedW / 2,
      wrappedY + wrappedH / 2 + 0.5,
    );
  } catch {
    ctx.fillStyle = textPrimary;
    ctx.font = `500 22px ${analogFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Langfuse Wrapped 2026", cardX + leftPad, cardY + headerH / 2);
  }

  // Standing pill on right side of left header
  ctx.font = `500 17px ${monoFont}`;
  const pillW = ctx.measureText(standing).width + 26;
  const pillH = 30;
  const pillX = splitX - leftPad - pillW;
  const pillY = cardY + (headerH - pillH) / 2;
  ctx.fillStyle = surfaceBg;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = textSecondary;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(standing, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

  // ── LEFT BODY: Identity, flat yellow-highlighted archetype, tagline, borderless KPIs ──
  const leftX = cardX + leftPad;
  const leftInnerW = leftW - leftPad * 2;
  const avatarR = 40;
  const avatarCx = leftX + avatarR;
  const avatarCy = bodyY + 66;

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
    ctx.fillStyle = surface1;
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = textPrimary;
    ctx.font = `500 28px ${analogFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(name), avatarCx, avatarCy + 1);
  }

  ctx.strokeStyle = textPrimary;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
  ctx.stroke();

  const nameX = leftX + avatarR * 2 + 20;
  const nameMaxW = leftInnerW - avatarR * 2 - 20;
  const primaryIdentity = hasDistinctName ? name : `@${participant.login}`;

  let handleSize = 44;
  ctx.font = `500 ${handleSize}px ${analogFont}`;
  while (ctx.measureText(primaryIdentity).width > nameMaxW && handleSize > 26) {
    handleSize -= 2;
    ctx.font = `500 ${handleSize}px ${analogFont}`;
  }

  ctx.fillStyle = textPrimary;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    truncateText(ctx, primaryIdentity, nameMaxW),
    nameX,
    avatarCy - 12,
  );

  // Secondary identity line (uses a drawn separator dot, never a middle-dot character)
  ctx.fillStyle = textTertiary;
  ctx.font = `500 17px ${monoFont}`;
  const secondaryY = avatarCy + 21;
  if (hasDistinctName) {
    ctx.fillText(
      truncateText(ctx, `@${participant.login}`, nameMaxW),
      nameX,
      secondaryY,
    );
  } else {
    const firstPart = participant.isTeam ? "Langfuse" : "GitHub";
    const secondPart = participant.isTeam ? "Core team" : "Open source";
    ctx.fillText(firstPart, nameX, secondaryY);
    const firstW = ctx.measureText(firstPart).width;
    const dotX = nameX + firstW + 12;
    ctx.beginPath();
    ctx.arc(dotX, secondaryY - 1, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(
      truncateText(ctx, secondPart, Math.max(40, nameMaxW - firstW - 24)),
      dotX + 12,
      secondaryY,
    );
  }

  // Hero archetype with flat Langfuse TextHighlight band (no border, no drop shadow)
  let titleSize = 84;
  ctx.font = `500 ${titleSize}px ${analogFont}`;
  while (
    ctx.measureText(badge.title).width + 12 > leftInnerW &&
    titleSize > 44
  ) {
    titleSize -= 2;
    ctx.font = `500 ${titleSize}px ${analogFont}`;
  }
  const titleW = ctx.measureText(badge.title).width;
  const titleCenterY = bodyY + 190;
  const bandH = titleSize * 0.88;
  const bandY = titleCenterY - bandH / 2 - 2;

  ctx.fillStyle = highlightYellow;
  ctx.fillRect(leftX - 4, bandY, titleW + 10, bandH);

  ctx.fillStyle = textPrimary;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(badge.title, leftX, titleCenterY);

  // Tagline directly beneath archetype
  ctx.fillStyle = textSecondary;
  ctx.font = `400 24px ${sansFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const taglineLines = wrapLines(ctx, badge.tagline, leftInnerW, 2);
  const taglineStartY = bandY + bandH + 40;
  taglineLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, taglineStartY + idx * 31);
  });

  // Bottom borderless KPI strip with top hairline + clean vertical dividers
  const stripTopY = bodyY + bodyH - 134;
  ctx.strokeStyle = lineSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX, stripTopY + 0.5);
  ctx.lineTo(leftX + leftInnerW, stripTopY + 0.5);
  ctx.stroke();

  const cellW = leftInnerW / stats.length;
  const isThreeStats = stats.length >= 3;
  stats.forEach((cell, idx) => {
    const cx = leftX + idx * cellW;
    const textX = idx === 0 ? cx : cx + 22;
    const maxCellW = idx === 0 ? cellW - 18 : cellW - 30;

    if (idx > 0) {
      ctx.strokeStyle = lineSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + 0.5, stripTopY + 12);
      ctx.lineTo(cx + 0.5, bodyY + bodyH - 18);
      ctx.stroke();
    }

    ctx.fillStyle = textPrimary;
    ctx.font = `500 ${isThreeStats ? 48 : 58}px ${analogFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(cell.value, textX, stripTopY + (isThreeStats ? 66 : 70));

    ctx.fillStyle = textSecondary;
    ctx.font = `400 ${isThreeStats ? 18 : 20}px ${sansFont}`;
    ctx.fillText(
      truncateText(ctx, cell.label, maxCellW),
      textX,
      stripTopY + (isThreeStats ? 98 : 104),
    );
  });

  // Left footer URL
  ctx.fillStyle = textPrimary;
  ctx.font = `500 19px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("langfuse.com/wrapped", leftX, bodyY + bodyH + footerH / 2 + 1);

  // ── RIGHT HEADER: Yellow dot + Trace + 365d pill ──
  const rightPad = 24;
  const dotCx = splitX + rightPad + 7;
  const dotCy = cardY + headerH / 2;
  ctx.fillStyle = highlightYellow;
  ctx.beginPath();
  ctx.arc(dotCx, dotCy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = highlightBarBorder;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = textPrimary;
  ctx.font = `500 21px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Trace", splitX + rightPad + 23, dotCy + 1);

  const durText = "365d";
  ctx.font = `500 17px ${monoFont}`;
  const durW = ctx.measureText(durText).width + 26;
  const durH = 30;
  const durX = cardX + cardW - rightPad - durW;
  const durY = cardY + (headerH - durH) / 2;
  ctx.fillStyle = surfaceBg;
  drawRoundedRect(ctx, durX, durY, durW, durH, durH / 2);
  ctx.fill();
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = textPrimary;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(durText, durX + durW / 2, durY + durH / 2 + 0.5);

  // ── RIGHT BODY: Langfuse Design-System Trace Waterfall ──
  const traceRows = buildTraceWaterfallRows(participant);
  const compact = traceRows.length >= 5;
  const rootH = compact ? 66 : 76;
  const childH = compact ? 60 : 72;
  const rowGap = compact ? 10 : 14;
  const childCount = Math.max(0, traceRows.length - 1);
  const totalStackH =
    rootH +
    (childCount > 0 ? 16 : 0) +
    childCount * childH +
    Math.max(0, childCount - 1) * rowGap;
  let currentY = bodyY + Math.max(20, (bodyH - totalStackH) / 2);

  const rootX = splitX + rightPad;
  const rootW = rightW - rightPad * 2;
  const rail1X = rootX + 16;
  const rail2X = rail1X + 20;
  const rightContentEdge = rootX + rootW - 14;

  // Track vertical ranges for clean depth-1 and depth-2 tree rails
  const rowPositions: Array<{
    row: TraceWaterfallRow;
    top: number;
    bottom: number;
  }> = [];

  traceRows.forEach((row) => {
    const h = row.depth === 0 ? rootH : childH;
    rowPositions.push({ row, top: currentY, bottom: currentY + h });
    currentY += h + (row.depth === 0 ? 16 : rowGap);
  });

  // Draw vertical tree rails behind child rows
  const depth1Positions = rowPositions.filter((p) => p.row.depth === 1);
  if (depth1Positions.length > 0) {
    const railTop = rowPositions[0].bottom + 4;
    const railBottom = depth1Positions[depth1Positions.length - 1].bottom - 4;
    ctx.strokeStyle = lineStructure;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rail1X + 0.5, railTop);
    ctx.lineTo(rail1X + 0.5, railBottom);
    ctx.stroke();
  }

  const depth2Positions = rowPositions.filter((p) => p.row.depth === 2);
  if (depth2Positions.length > 0) {
    const railTop = depth2Positions[0].top + 4;
    const railBottom = depth2Positions[depth2Positions.length - 1].bottom - 4;
    ctx.strokeStyle = lineStructure;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rail2X + 0.5, railTop);
    ctx.lineTo(rail2X + 0.5, railBottom);
    ctx.stroke();
  }

  // Render root + child span rows
  rowPositions.forEach(({ row, top }) => {
    const iconColor = getObservationIconColor(row.kind);

    if (row.depth === 0) {
      // Recessed CornerBox root span
      ctx.fillStyle = surface1;
      ctx.fillRect(rootX, top, rootW, rootH);
      ctx.strokeStyle = lineStructure;
      ctx.lineWidth = 1;
      ctx.strokeRect(rootX + 0.5, top + 0.5, rootW - 1, rootH - 1);
      drawCornerBrackets(
        ctx,
        rootX + 0.5,
        top + 0.5,
        rootW - 1,
        rootH - 1,
        8,
        lineCta,
        1.25,
      );

      const innerPadX = 16;
      const topCenterY = top + (compact ? 23 : 27);
      const iconCx = rootX + innerPadX + 8;
      drawObservationIcon(
        ctx,
        row.kind,
        iconCx,
        topCenterY,
        iconColor,
        compact ? 1.15 : 1.25,
      );

      const labelX = iconCx + 18;
      ctx.fillStyle = textPrimary;
      ctx.font = `500 ${compact ? 18 : 20}px ${monoFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        truncateText(ctx, row.label, rootX + rootW - labelX - innerPadX),
        labelX,
        topCenterY + 0.5,
      );

      // Full-width dark ink root bar
      const trackX = rootX + innerPadX;
      const trackW = rootW - innerPadX * 2;
      const trackH = compact ? 9 : 10;
      const trackY = top + rootH - (compact ? 18 : 21);
      ctx.fillStyle = textPrimary;
      drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 1.5);
      ctx.fill();
    } else {
      const contentX = row.depth === 1 ? rail1X + 18 : rail2X + 18;
      const topCenterY = top + (compact ? 18 : 22);
      const iconCx = contentX + 8;

      drawObservationIcon(
        ctx,
        row.kind,
        iconCx,
        topCenterY,
        iconColor,
        compact ? 1.1 : 1.2,
      );

      let countReserve = 0;
      if (row.count) {
        ctx.fillStyle = textTertiary;
        ctx.font = `500 ${compact ? 17 : 19}px ${monoFont}`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(row.count, rightContentEdge, topCenterY + 0.5);
        countReserve = ctx.measureText(row.count).width + 14;
      }

      const labelX = iconCx + 18;
      const labelMaxW = rightContentEdge - labelX - countReserve;
      ctx.fillStyle = textPrimary;
      ctx.font = `500 ${compact ? 18 : 19}px ${monoFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        truncateText(ctx, row.label, labelMaxW),
        labelX,
        topCenterY + 0.5,
      );

      // Waterfall bar track + segment
      const trackX = contentX;
      const trackW = rightContentEdge - contentX;
      const trackH = compact ? 8 : 9;
      const trackY = top + childH - (compact ? 16 : 20);

      ctx.fillStyle = surface2;
      drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 1.5);
      ctx.fill();

      const segX = trackX + trackW * row.barStart;
      const segW = Math.min(
        Math.max(24, trackW * row.barSpan),
        trackX + trackW - segX,
      );

      if (row.barVariant === "highlight") {
        ctx.fillStyle = highlightYellow;
        drawRoundedRect(ctx, segX, trackY, segW, trackH, 1.5);
        ctx.fill();
        ctx.strokeStyle = highlightBarBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = barMuted;
        drawRoundedRect(ctx, segX, trackY, segW, trackH, 1.5);
        ctx.fill();
      }
    }
  });

  // ── RIGHT FOOTER: 2026 / Featured PR + yellow checkmark Shipped pill ──
  const rightFooterCy = bodyY + bodyH + footerH / 2 + 1;
  const statusText = participant.prs > 0 ? "Shipped" : "Active";
  ctx.font = `500 17px ${monoFont}`;
  const statusTextW = ctx.measureText(statusText).width;
  const stW = statusTextW + 44;
  const stH = 30;
  const stX = cardX + cardW - rightPad - stW;
  const stY = bodyY + bodyH + (footerH - stH) / 2;

  ctx.fillStyle = highlightYellow;
  drawRoundedRect(ctx, stX, stY, stW, stH, stH / 2);
  ctx.fill();
  ctx.strokeStyle = yellowBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  drawCheckmark(ctx, stX + 18, stY + stH / 2, textPrimary);
  ctx.fillStyle = textPrimary;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(statusText, stX + 30, stY + stH / 2 + 0.5);

  if (extra?.highlightPr) {
    ctx.fillStyle = textSecondary;
    ctx.font = `500 17px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const prRef = `${extra.highlightPr.repo}#${extra.highlightPr.number}`;
    const maxPrW = stX - (splitX + rightPad) - 14;
    ctx.fillText(
      truncateText(ctx, prRef, maxPrW),
      splitX + rightPad,
      rightFooterCy,
    );
  } else {
    ctx.fillStyle = textTertiary;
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
  const traceRows = buildTraceWaterfallRows(participant);
  const rootRow = traceRows[0];
  const childRows = traceRows.slice(1);
  const statusLabel = participant.prs > 0 ? "Shipped" : "Active";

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
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-line-structure">
          {/* Left column: identity, archetype, KPIs, striped footer */}
          <div className="md:col-span-7 flex flex-col bg-surface-bg">
            <div className="min-h-12 border-b border-line-structure px-5 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-2">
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
                <span className="h-4 w-px bg-line-structure" aria-hidden />
                <span className="inline-flex items-center rounded-full border border-line-cta/20 bg-surface-cta-primary px-2.5 py-0.5 font-mono text-[12px] font-medium text-text-primary">
                  Wrapped 2026
                </span>
              </div>
              <span className="inline-flex items-center rounded-full border border-line-structure bg-surface-bg px-2.5 py-0.5 font-mono text-[12px] font-medium tabular-nums text-text-secondary">
                {standing}
              </span>
            </div>

            <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-7">
              <div className="flex flex-col gap-6">
                <div className="flex items-center gap-3.5 min-w-0">
                  {participant.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={participant.avatarUrl}
                      alt={name}
                      className="h-14 w-14 shrink-0 rounded-full object-cover border border-text-primary bg-surface-1"
                    />
                  ) : (
                    <span className="h-14 w-14 shrink-0 rounded-full border border-text-primary bg-surface-1 flex items-center justify-center font-analog text-[18px] font-medium text-text-primary">
                      {getInitials(name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="font-analog text-[24px] sm:text-[28px] font-medium leading-tight text-text-primary truncate">
                      {hasDistinctName ? name : `@${participant.login}`}
                    </div>
                    <a
                      href={`https://github.com/${participant.login}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[12px] text-text-tertiary hover:text-text-primary no-underline mt-0.5"
                    >
                      {hasDistinctName ? (
                        <span>@{participant.login}</span>
                      ) : (
                        <>
                          <span>
                            {participant.isTeam ? "Langfuse" : "GitHub"}
                          </span>
                          <span
                            className="h-[3px] w-[3px] rounded-full bg-text-tertiary"
                            aria-hidden
                          />
                          <span>
                            {participant.isTeam ? "Core team" : "Open source"}
                          </span>
                        </>
                      )}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div>
                  <div className="font-analog text-[36px] sm:text-[46px] font-medium leading-[108%] tracking-tight text-text-primary">
                    <TextHighlight
                      highlightClassName="inset-y-[4%] h-[92%] top-0 translate-y-0"
                      className="inline-block px-1 text-text-primary dark:text-surface-bg"
                    >
                      {badge.title}
                    </TextHighlight>
                  </div>
                  <p className="mt-3 text-[15px] sm:text-[16px] leading-relaxed text-text-secondary max-w-md">
                    {badge.tagline}
                  </p>
                </div>
              </div>

              <div
                className={`border-t border-line-structure/80 pt-4 grid divide-x divide-line-structure/80 ${
                  stats.length === 2 ? "grid-cols-2" : "grid-cols-3"
                }`}
              >
                {stats.map((cell, idx) => (
                  <div
                    key={cell.label}
                    className={idx === 0 ? "pr-4" : "pl-4 pr-2"}
                  >
                    <div className="font-analog text-[34px] sm:text-[40px] font-medium leading-none tracking-tight tabular-nums text-text-primary">
                      {cell.value}
                    </div>
                    <div className="mt-2 text-[13px] sm:text-[14px] text-text-secondary">
                      {cell.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="with-stripes min-h-11 border-t border-line-structure px-5 py-2.5 sm:px-6 flex items-center font-mono text-[13px] font-medium text-text-primary">
              langfuse.com/wrapped
            </div>
          </div>

          {/* Right column: Langfuse design-system Trace waterfall */}
          <div className="md:col-span-5 flex flex-col bg-surface-bg">
            <div className="min-h-12 border-b border-line-structure px-5 py-2.5 flex items-center justify-between gap-2 font-mono text-[13px]">
              <span className="inline-flex items-center gap-2 font-medium text-text-primary">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-line-cta/50 bg-surface-cta-primary"
                  aria-hidden
                />
                Trace
              </span>
              <span className="inline-flex items-center rounded-full border border-line-structure bg-surface-bg px-2.5 py-0.5 text-[12px] font-medium tabular-nums text-text-primary">
                365d
              </span>
            </div>

            <div className="flex-1 p-5 flex flex-col justify-center">
              {rootRow && (
                <CornerBox className="bg-surface-1 px-3.5 py-3">
                  <div className="flex items-center gap-2 font-mono text-[13px] font-medium text-text-primary">
                    <ObservationIcon kind={rootRow.kind} />
                    <span className="truncate">{rootRow.label}</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full rounded-[1px] bg-text-primary" />
                </CornerBox>
              )}

              {childRows.length > 0 && (
                <div className="mt-1 flex flex-col">
                  {childRows.filter((row) => row.depth === 1).length > 0 && (
                    <div className="ml-3.5 border-l border-line-structure pl-4 pt-3 pb-1 flex flex-col gap-3.5">
                      {childRows
                        .filter((row) => row.depth === 1)
                        .map((row) => (
                          <div key={row.id}>
                            <div className="flex items-center justify-between gap-2 font-mono text-[13px]">
                              <span className="inline-flex items-center gap-2 min-w-0 text-text-primary">
                                <ObservationIcon kind={row.kind} />
                                <span className="truncate">{row.label}</span>
                              </span>
                              {row.count && (
                                <span className="shrink-0 tabular-nums text-text-tertiary text-[12px]">
                                  {row.count}
                                </span>
                              )}
                            </div>
                            <div className="mt-2 relative h-2 w-full rounded-[1px] bg-surface-2 overflow-hidden">
                              <div
                                className={
                                  row.barVariant === "highlight"
                                    ? "absolute inset-y-0 rounded-[1px] bg-surface-cta-primary border border-line-cta/55"
                                    : "absolute inset-y-0 rounded-[1px] bg-text-tertiary"
                                }
                                style={{
                                  left: `${Math.round(row.barStart * 100)}%`,
                                  width: `${Math.round(row.barSpan * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                    </div>
                  )}

                  {childRows.filter((row) => row.depth >= 2).length > 0 && (
                    <div className="ml-7 mt-2.5 border-l border-line-structure pl-4 py-0.5 flex flex-col gap-3">
                      {childRows
                        .filter((row) => row.depth >= 2)
                        .map((row) => (
                          <div key={row.id}>
                            <div className="flex items-center justify-between gap-2 font-mono text-[13px]">
                              <span className="inline-flex items-center gap-2 min-w-0 text-text-primary">
                                <ObservationIcon kind={row.kind} />
                                <span className="truncate">{row.label}</span>
                              </span>
                              {row.count && (
                                <span className="shrink-0 tabular-nums text-text-tertiary text-[12px]">
                                  {row.count}
                                </span>
                              )}
                            </div>
                            <div className="mt-2 relative h-2 w-full rounded-[1px] bg-surface-2 overflow-hidden">
                              <div
                                className="absolute inset-y-0 rounded-[1px] bg-text-tertiary"
                                style={{
                                  left: `${Math.round(row.barStart * 100)}%`,
                                  width: `${Math.round(row.barSpan * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="min-h-11 border-t border-line-structure px-5 py-2.5 flex items-center justify-between gap-2 font-mono text-[13px]">
              {extra?.highlightPr ? (
                <a
                  href={extra.highlightPr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 min-w-0 text-text-secondary hover:text-text-primary no-underline truncate"
                >
                  <span className="truncate">
                    {extra.highlightPr.repo}#{extra.highlightPr.number}
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ) : (
                <span className="text-text-tertiary">2026</span>
              )}
              <span className="inline-flex items-center gap-1 shrink-0 rounded-full border border-line-cta/20 bg-surface-cta-primary px-2.5 py-0.5 text-[12px] font-medium text-text-primary">
                <Check className="w-3 h-3" strokeWidth={2.25} />
                {statusLabel}
              </span>
            </div>
          </div>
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
