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
  if (extra?.rank) return `Rank #${extra.rank}`;
  if (participant.isTeam) return "Core team";
  return "OSS 2026";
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
      label: participant.issues === 1 ? "Issue opened" : "Issues opened",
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
      cells.push({ value: "Core", label: "Langfuse team" });
    } else {
      cells.push({ value: "2026", label: "OSS contributor" });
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
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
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
  barRatio?: number;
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
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "agent") {
    // Minimal bot head matching Lucide Bot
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
    // 4-point spark/fan matching generation observation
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
    // Horizontal double-headed arrow matching MoveHorizontal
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
    // Diagonal wrench matching Lucide Wrench
    ctx.beginPath();
    ctx.moveTo(cx - 4.8, cy + 4.8);
    ctx.lineTo(cx + 1.2, cy - 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 2.8, cy - 2.8, 3.1, 0.35 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else {
    // Hollow circle for event / overflow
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

  const surfaceBg = token("--surface-bg", "#f6f6f3");
  const surface1 = token("--surface-1", "#edede8");
  const lineStructure = token("--line-structure", "#cfcfc9");
  const lineCta = token("--line-cta", "#404039");
  const textPrimary = token("--text-primary", "#222220");
  const textSecondary = token("--text-secondary", "#3d3d38");
  const textTertiary = token("--text-tertiary", "#6b6b66");
  const colorAgent = token("--text-links", "#4f39f6");
  const colorGen = token("--text-code-pink", "#d05376");
  const colorSpan = token("--text-code-blue", "#438aa5");
  const colorTool = token("--text-code-orange", "#c17e2e");
  const highlightYellow = "#f8ff72";
  const isDark = document.documentElement.classList.contains("dark");
  const highlightInk = isDark ? surfaceBg : textPrimary;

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

  // Outer architectural paper + subtle blueprint grid
  ctx.fillStyle = isDark ? "#131312" : "#efefe9";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = isDark
    ? "rgba(255, 255, 255, 0.045)"
    : "rgba(34, 34, 32, 0.045)";
  ctx.lineWidth = 1;
  const gridStep = 24;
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

  // Editorial card frame with subtle elevation shadow
  const pad = 34;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  const headerH = 60;
  const footerH = 42;
  const bodyY = cardY + headerH;
  const bodyH = cardH - headerH - footerH;
  const splitX = cardX + 648;

  ctx.save();
  ctx.shadowColor = isDark ? "rgba(0, 0, 0, 0.45)" : "rgba(34, 34, 32, 0.08)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = surfaceBg;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  // Right column tinted panel + soft micro-grid
  ctx.fillStyle = surface1;
  ctx.fillRect(splitX, bodyY, cardX + cardW - splitX, bodyH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(splitX, bodyY, cardX + cardW - splitX, bodyH);
  ctx.clip();
  ctx.fillStyle = isDark
    ? "rgba(255, 255, 255, 0.045)"
    : "rgba(34, 34, 32, 0.055)";
  for (let dx = splitX + 16; dx < cardX + cardW; dx += 18) {
    for (let dy = bodyY + 16; dy < bodyY + bodyH; dy += 18) {
      ctx.fillRect(dx, dy, 1.25, 1.25);
    }
  }
  ctx.restore();

  // Card structural border & dividers
  ctx.strokeStyle = lineStructure;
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

  // Signature corner brackets on outer card
  drawCornerBrackets(ctx, cardX, cardY, cardW, cardH, 14, lineCta);

  // Header strip: Langfuse logo + Wrapped 2026 + standing badge
  try {
    const logo = await loadImage(
      isDark ? "/langfuse_logo_white.svg" : "/langfuse_logo.svg",
    );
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
    ctx.strokeStyle = lineStructure;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(sepX, cardY + 20);
    ctx.lineTo(sepX, cardY + headerH - 20);
    ctx.stroke();

    ctx.fillStyle = textSecondary;
    ctx.font = `400 14.5px ${sansFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText("Wrapped 2026", sepX + 16, cardY + headerH / 2 + 0.5);
  } catch {
    ctx.fillStyle = textPrimary;
    ctx.font = `500 20px ${analogFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText("Langfuse Wrapped 2026", cardX + 30, cardY + headerH / 2);
  }

  // Right header standing badge
  const isHighlightedStanding = Boolean(extra?.rank) || participant.isTeam;
  ctx.font = `500 12.5px ${monoFont}`;
  const pillTextW = ctx.measureText(standing).width;
  const pillDotSpace = isHighlightedStanding ? 14 : 0;
  const pillW = pillTextW + 24 + pillDotSpace;
  const pillH = 28;
  const pillX = cardX + cardW - 30 - pillW;
  const pillY = cardY + (headerH - pillH) / 2;

  if (isHighlightedStanding) {
    ctx.fillStyle = textPrimary;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 2.5);
    ctx.fill();
    ctx.fillStyle = highlightYellow;
    ctx.beginPath();
    ctx.arc(pillX + 14, pillY + pillH / 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = surfaceBg;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(standing, pillX + 24, pillY + pillH / 2 + 0.5);
  } else {
    ctx.fillStyle = surface1;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 2.5);
    ctx.fill();
    ctx.strokeStyle = lineStructure;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = textPrimary;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(standing, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
  }

  // Left column: Identity row
  const leftX = cardX + 36;
  const leftInnerW = splitX - cardX - 72;
  const avatarR = 33;
  const avatarCx = leftX + avatarR;
  const avatarCy = bodyY + 62;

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
    ctx.font = `500 22px ${analogFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(name), avatarCx, avatarCy + 1);
  }
  // Crisp double ring around avatar
  ctx.strokeStyle = surfaceBg;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 2.5, 0, Math.PI * 2);
  ctx.stroke();

  const nameX = leftX + avatarR * 2 + 20;
  const nameMaxW = leftInnerW - avatarR * 2 - 20;
  ctx.fillStyle = textPrimary;
  ctx.font = `500 29px ${analogFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(truncateText(ctx, name, nameMaxW), nameX, avatarCy - 2);

  ctx.fillStyle = textTertiary;
  ctx.font = `400 15px ${monoFont}`;
  ctx.fillText(
    truncateText(ctx, `@${participant.login}`, nameMaxW),
    nameX,
    avatarCy + 22,
  );

  // Archetype title with tailored marker highlight
  const titleY = bodyY + 186;
  let titleSize = 48;
  ctx.font = `500 ${titleSize}px ${analogFont}`;
  while (ctx.measureText(badge.title).width > leftInnerW && titleSize > 30) {
    titleSize -= 2;
    ctx.font = `500 ${titleSize}px ${analogFont}`;
  }
  const titleMetrics = ctx.measureText(badge.title);
  const hlH = titleSize * 0.62;
  ctx.fillStyle = highlightYellow;
  drawRoundedRect(
    ctx,
    leftX - 4,
    titleY - hlH * 0.84,
    titleMetrics.width + 8,
    hlH,
    2,
  );
  ctx.fill();

  ctx.fillStyle = highlightInk;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(badge.title, leftX, titleY);

  // Tagline
  ctx.fillStyle = textSecondary;
  ctx.font = `400 18px ${sansFont}`;
  const taglineLines = wrapLines(ctx, badge.tagline, leftInnerW, 2);
  taglineLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, titleY + 38 + idx * 26);
  });

  // Bottom architectural stat strip on left column
  const stripH = 114;
  const stripY = bodyY + bodyH - 34 - stripH;

  ctx.fillStyle = textTertiary;
  ctx.font = `400 12px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("2026 contributions", leftX, stripY - 12);

  ctx.fillStyle = surface1;
  ctx.fillRect(leftX, stripY, leftInnerW, stripH);
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(leftX + 0.5, stripY + 0.5, leftInnerW - 1, stripH - 1);

  const cellW = leftInnerW / stats.length;
  stats.forEach((cell, idx) => {
    const cx = leftX + idx * cellW;
    if (idx > 0) {
      ctx.strokeStyle = lineStructure;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx + 0.5, stripY);
      ctx.lineTo(cx + 0.5, stripY + stripH);
      ctx.stroke();
    }
    ctx.fillStyle = textPrimary;
    ctx.font = `600 42px ${sansFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(cell.value, cx + 20, stripY + 60);

    ctx.fillStyle = textTertiary;
    ctx.font = `400 13.5px ${sansFont}`;
    ctx.fillText(
      truncateText(ctx, cell.label, cellW - 32),
      cx + 20,
      stripY + 88,
    );
  });
  drawCornerBrackets(ctx, leftX, stripY, leftInnerW, stripH, 8, lineCta);

  // Right column: Langfuse Contributor Observation Tree panel
  const rightPad = 24;
  const panelX = splitX + rightPad;
  const panelW = cardX + cardW - splitX - rightPad * 2;
  const hasHighlight = Boolean(extra?.highlightPr);
  const highlightBoxH = hasHighlight ? 68 : 0;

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
      barRatio: Math.max(0.28, participant.prs / totalUnits),
    });
  }
  if (participant.issues > 0) {
    traceRows.push({
      label: "issues-opened",
      meta: `${participant.issues} ${participant.issues === 1 ? "issue" : "issues"}`,
      kind: "tool",
      color: colorTool,
      depth: 1,
      barRatio: Math.max(0.18, participant.issues / totalUnits),
    });
  }
  if (participant.discussions > 0) {
    traceRows.push({
      label: "discussions",
      meta: `${participant.discussions} ${participant.discussions === 1 ? "thread" : "threads"}`,
      kind: "event",
      color: textTertiary,
      depth: 1,
      barRatio: Math.max(0.16, participant.discussions / totalUnits),
    });
  }
  if (participant.repos.length > 0) {
    traceRows.push({
      label: "repositories",
      meta: `${participant.repos.length} ${participant.repos.length === 1 ? "repo" : "repos"}`,
      kind: "span",
      color: colorSpan,
      depth: 1,
      barRatio: Math.min(1, Math.max(0.25, participant.repos.length / 8)),
    });
    const shownRepos =
      participant.repos.length <= 3
        ? participant.repos
        : participant.repos.slice(0, 2);
    for (const repo of shownRepos) {
      traceRows.push({
        label: repo,
        kind: "tool",
        color: colorTool,
        depth: 2,
      });
    }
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
    });
  }

  // Size trace card snugly to its rows and vertically center the right stack
  const inspectorBarH = 32;
  const maxBodyPanelH = bodyH - 48 - (hasHighlight ? highlightBoxH + 14 : 0);
  const rowHeights = traceRows.map((row) => (row.meta || row.chip ? 52 : 30));
  let fittedRowsCount = 0;
  let fittedRowsH = 0;
  for (let i = 0; i < rowHeights.length; i++) {
    if (inspectorBarH + fittedRowsH + rowHeights[i] + 10 <= maxBodyPanelH) {
      fittedRowsH += rowHeights[i];
      fittedRowsCount++;
    } else {
      break;
    }
  }
  const panelH = inspectorBarH + fittedRowsH + 10;
  const stackH = panelH + (hasHighlight ? 14 + highlightBoxH : 0);
  const panelY = bodyY + Math.max(24, Math.floor((bodyH - stackH) / 2));

  // Trace panel shell
  ctx.fillStyle = surfaceBg;
  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 3);
  ctx.fill();
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Trace inspector header bar
  ctx.fillStyle = isDark ? "rgba(255,255,255,0.03)" : "rgba(34,34,32,0.03)";
  ctx.fillRect(panelX + 1, panelY + 1, panelW - 2, inspectorBarH - 1);
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX, panelY + inspectorBarH + 0.5);
  ctx.lineTo(panelX + panelW, panelY + inspectorBarH + 0.5);
  ctx.stroke();

  ctx.fillStyle = textSecondary;
  ctx.font = `500 11.5px ${monoFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Trace", panelX + 14, panelY + inspectorBarH / 2 + 0.5);

  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.arc(panelX + panelW - 58, panelY + inspectorBarH / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = textTertiary;
  ctx.font = `400 11px ${monoFont}`;
  ctx.textAlign = "right";
  ctx.fillText("365d", panelX + panelW - 14, panelY + inspectorBarH / 2 + 0.5);

  let rowY = panelY + inspectorBarH;

  traceRows.slice(0, fittedRowsCount).forEach((row, index) => {
    const rowH = rowHeights[index];

    if (row.selected) {
      ctx.fillStyle = surface1;
      ctx.fillRect(panelX + 1, rowY + 1, panelW - 2, rowH - 1);
      drawCornerBrackets(
        ctx,
        panelX + 1,
        rowY + 1,
        panelW - 2,
        rowH - 1,
        6,
        lineCta,
      );
    }

    // Guide rails for nested rows
    const baseLeft = panelX + 16;
    const indentStep = 22;
    if (row.depth > 0) {
      ctx.strokeStyle = lineStructure;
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
          const elbowY = rowY + 16;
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
    const iconY = rowY + 16;
    drawObservationIcon(ctx, row.kind, iconX, iconY, row.color);

    // Optional mini trace waterfall bar on right side of top-level children
    const hasWaterfall = typeof row.barRatio === "number";
    const barW = 54;
    const barX = panelX + panelW - 14 - barW;
    if (hasWaterfall && row.barRatio !== undefined) {
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(34,34,32,0.07)";
      drawRoundedRect(ctx, barX, iconY - 3, barW, 6, 2);
      ctx.fill();
      ctx.fillStyle = row.color;
      ctx.globalAlpha = 0.72;
      drawRoundedRect(
        ctx,
        barX,
        iconY - 3,
        Math.max(8, barW * row.barRatio),
        6,
        2,
      );
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const textX = iconX + 15;
    const rightReserve = hasWaterfall ? barW + 24 : 14;
    const maxTextW = panelX + panelW - textX - rightReserve;
    ctx.fillStyle = textPrimary;
    ctx.font = `${row.selected ? 500 : 400} 13.5px ${sansFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateText(ctx, row.label, maxTextW), textX, iconY + 0.5);

    if (row.meta || row.chip) {
      let curX = textX;
      const metaY = rowY + 37;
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
        ctx.fillStyle = isDark
          ? "rgba(255, 255, 255, 0.09)"
          : "rgba(64, 61, 57, 0.09)";
        drawRoundedRect(ctx, curX, metaY - 9.5, chipW, 19, 3);
        ctx.fill();
        ctx.fillStyle = textPrimary;
        ctx.fillText(chipLabel, curX + 7, metaY + 0.5);
      }
    }

    rowY += rowH;
  });

  // Optional featured PR box at bottom of right column
  if (extra?.highlightPr) {
    const prY = panelY + panelH + 14;
    ctx.fillStyle = surfaceBg;
    drawRoundedRect(ctx, panelX, prY, panelW, highlightBoxH, 3);
    ctx.fill();
    ctx.strokeStyle = lineStructure;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = textTertiary;
    ctx.font = `400 11px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(
      `Featured PR: ${extra.highlightPr.repo}#${extra.highlightPr.number}`,
      panelX + 14,
      prY + 24,
    );

    ctx.fillStyle = textPrimary;
    ctx.font = `400 13px ${sansFont}`;
    ctx.fillText(
      truncateText(ctx, extra.highlightPr.title, panelW - 28),
      panelX + 14,
      prY + 48,
    );
  }

  // Footer strip
  const footerCenterY = bodyY + bodyH + footerH / 2 + 1;
  ctx.fillStyle = textSecondary;
  ctx.font = `400 12.5px ${monoFont}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("langfuse.com/wrapped", cardX + 30, footerCenterY);
  ctx.fillStyle = textTertiary;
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
  const name = extra?.name?.trim() || participant.login;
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
      <CornerBox className="overflow-hidden">
        <div className="border-b border-line-structure px-5 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2">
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
            <span className="text-[12px] text-text-tertiary">Wrapped 2026</span>
          </div>
          <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-text-primary">
            {standing}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-line-structure">
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-start gap-5">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {participant.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={participant.avatarUrl}
                    alt={name}
                    className="h-12 w-12 shrink-0 rounded-full object-cover border border-line-structure bg-surface-1"
                  />
                ) : (
                  <span className="h-12 w-12 shrink-0 rounded-full border border-line-structure bg-surface-1 flex items-center justify-center font-analog text-[15px] font-medium text-text-primary">
                    {getInitials(name)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="font-analog text-[20px] sm:text-[22px] font-medium leading-tight text-text-primary truncate">
                    {name}
                  </div>
                  <a
                    href={`https://github.com/${participant.login}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[12px] text-text-tertiary hover:text-text-primary no-underline mt-0.5"
                  >
                    <span>@{participant.login}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div>
                <div className="font-analog text-[24px] sm:text-[28px] font-medium leading-[120%] tracking-tight text-text-primary">
                  <TextHighlight
                    highlightClassName="mix-blend-multiply dark:mix-blend-normal"
                    className="inline-block dark:text-surface-bg"
                  >
                    {badge.title}
                  </TextHighlight>
                </div>
                <p className="mt-3.5 text-[13px] sm:text-[14px] leading-relaxed text-text-secondary max-w-md">
                  {badge.tagline}
                </p>
              </div>
            </div>

            <div
              className={`grid border border-line-structure divide-x divide-line-structure bg-surface-1/40 ${
                stats.length === 2 ? "grid-cols-2" : "grid-cols-3"
              }`}
            >
              {stats.map((cell) => (
                <div key={cell.label} className="px-2.5 py-3 sm:px-4 sm:py-3.5">
                  <div className="font-sans text-[22px] sm:text-[28px] font-semibold leading-none tracking-tight tabular-nums text-text-primary">
                    {cell.value}
                  </div>
                  <div className="mt-1.5 text-[11px] sm:text-[12px] leading-tight text-text-tertiary">
                    {cell.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-5 p-4 sm:p-5 bg-surface-1/50 flex flex-col justify-between gap-3">
            <div className="rounded-[2px] border border-line-structure bg-surface-bg overflow-hidden">
              <ObservationTree key={participant.login} nodes={treeNodes} />
            </div>

            {extra?.highlightPr && (
              <a
                href={extra.highlightPr.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-[2px] border border-line-structure bg-surface-bg px-3 py-2 text-[12px] text-text-secondary hover:text-text-primary transition-colors no-underline"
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
            )}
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
