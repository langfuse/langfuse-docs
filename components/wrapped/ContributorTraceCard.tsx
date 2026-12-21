"use client";

import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CornerBox } from "@/components/ui/corner-box";
import { TextHighlight } from "@/components/ui/text-highlight";
import { ObservationTree, type ObservationNode } from "./ObservationTree";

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
  return extra?.percentileLabel || "OSS 2026";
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
  if (cells.length < 3) {
    if (extra?.rank) {
      cells.push({ value: `#${extra.rank}`, label: "Community rank" });
    } else if (participant.isTeam) {
      cells.push({ value: "Core", label: "Langfuse team" });
    } else if (extra?.percentileLabel && extra.percentileLabel !== "OSS 2026") {
      cells.push({ value: extra.percentileLabel, label: "Community tier" });
    } else {
      cells.push({ value: "2026", label: "Wrapped edition" });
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

  const rootChip = extra?.rank
    ? { label: `rank: #${extra.rank}` }
    : participant.isTeam
      ? { label: "team: core" }
      : extra?.percentileLabel
        ? { label: `tier: ${extra.percentileLabel.toLowerCase()}` }
        : undefined;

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
  color: string;
  depth: number;
  selected?: boolean;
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
  const highlightYellow = "#fbff7a";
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

  // Outer paper background
  ctx.fillStyle = surfaceBg;
  ctx.fillRect(0, 0, width, height);

  // Editorial card frame
  const pad = 28;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  const headerH = 62;
  const footerH = 44;
  const bodyY = cardY + headerH;
  const bodyH = cardH - headerH - footerH;
  const splitX = cardX + 668;

  // Card fill & right column tint
  ctx.fillStyle = surfaceBg;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.fillStyle = surface1;
  ctx.fillRect(splitX, bodyY, cardX + cardW - splitX, bodyH);

  // Card structural border & dividers
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  ctx.beginPath();
  ctx.moveTo(cardX, bodyY);
  ctx.lineTo(cardX + cardW, bodyY);
  ctx.moveTo(cardX, bodyY + bodyH);
  ctx.lineTo(cardX + cardW, bodyY + bodyH);
  ctx.moveTo(splitX, bodyY);
  ctx.lineTo(splitX, bodyY + bodyH);
  ctx.stroke();

  // Signature 8x8 corner brackets
  drawCornerBrackets(ctx, cardX, cardY, cardW, cardH, 12, lineCta);

  // Header strip: Langfuse logo + Wrapped 2026 + standing badge
  try {
    const logo = await loadImage(
      isDark ? "/langfuse_logo_white.svg" : "/langfuse_logo.svg",
    );
    const logoH = 26;
    const logoW = (logo.width / logo.height) * logoH;
    ctx.drawImage(
      logo,
      cardX + 28,
      cardY + (headerH - logoH) / 2,
      logoW,
      logoH,
    );

    const sepX = cardX + 28 + logoW + 16;
    ctx.strokeStyle = lineStructure;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sepX, cardY + 20);
    ctx.lineTo(sepX, cardY + headerH - 20);
    ctx.stroke();

    ctx.fillStyle = textTertiary;
    ctx.font = `400 15px ${sansFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText("Wrapped 2026", sepX + 16, cardY + headerH / 2 + 1);
  } catch {
    ctx.fillStyle = textPrimary;
    ctx.font = `500 20px ${analogFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText("Langfuse Wrapped 2026", cardX + 28, cardY + headerH / 2);
  }

  // Right header standing pill
  ctx.font = `500 13px ${monoFont}`;
  const pillTextW = ctx.measureText(standing).width;
  const pillW = pillTextW + 24;
  const pillH = 28;
  const pillX = cardX + cardW - 28 - pillW;
  const pillY = cardY + (headerH - pillH) / 2;
  ctx.fillStyle = surface1;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 3);
  ctx.fill();
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = textPrimary;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(standing, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

  // Left column: Identity row
  const leftX = cardX + 36;
  const leftInnerW = splitX - cardX - 72;
  const avatarR = 30;
  const avatarCx = leftX + avatarR;
  const avatarCy = bodyY + 58;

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
    ctx.font = `500 20px ${analogFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(name), avatarCx, avatarCy + 1);
  }
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
  ctx.stroke();

  const nameX = leftX + avatarR * 2 + 18;
  const nameMaxW = leftInnerW - avatarR * 2 - 18;
  ctx.fillStyle = textPrimary;
  ctx.font = `500 26px ${analogFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(truncateText(ctx, name, nameMaxW), nameX, avatarCy - 2);

  ctx.fillStyle = textTertiary;
  ctx.font = `400 15px ${monoFont}`;
  ctx.fillText(
    truncateText(ctx, `@${participant.login}`, nameMaxW),
    nameX,
    avatarCy + 20,
  );

  // Archetype title with yellow TextHighlight bar
  const titleY = bodyY + 182;
  let titleSize = 46;
  ctx.font = `500 ${titleSize}px ${analogFont}`;
  while (ctx.measureText(badge.title).width > leftInnerW && titleSize > 30) {
    titleSize -= 2;
    ctx.font = `500 ${titleSize}px ${analogFont}`;
  }
  const titleMetrics = ctx.measureText(badge.title);
  const hlH = titleSize * 0.72;
  ctx.fillStyle = highlightYellow;
  ctx.fillRect(leftX - 4, titleY - hlH * 0.92, titleMetrics.width + 8, hlH);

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

  // Bottom 2- or 3-cell stat strip on left column
  const stripH = 112;
  const stripY = bodyY + bodyH - 36 - stripH;
  ctx.fillStyle = surface1;
  ctx.fillRect(leftX, stripY, leftInnerW, stripH);
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(leftX, stripY, leftInnerW, stripH);

  const cellW = leftInnerW / stats.length;
  stats.forEach((cell, idx) => {
    const cx = leftX + idx * cellW;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(cx, stripY);
      ctx.lineTo(cx, stripY + stripH);
      ctx.stroke();
    }
    ctx.fillStyle = textPrimary;
    ctx.font = `500 40px ${analogFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(cell.value, cx + 20, stripY + 58);

    ctx.fillStyle = textTertiary;
    ctx.font = `400 14px ${sansFont}`;
    ctx.fillText(
      truncateText(ctx, cell.label, cellW - 32),
      cx + 20,
      stripY + 86,
    );
  });

  // Right column: Langfuse Contributor Observation Tree panel
  const rightPad = 24;
  const panelX = splitX + rightPad;
  const panelW = cardX + cardW - splitX - rightPad * 2;
  const panelY = bodyY + 26;
  const hasHighlight = Boolean(extra?.highlightPr);
  const highlightBoxH = hasHighlight ? 64 : 0;
  const panelH = bodyH - 52 - (hasHighlight ? highlightBoxH + 14 : 0);

  ctx.fillStyle = surfaceBg;
  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 3);
  ctx.fill();
  ctx.strokeStyle = lineStructure;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  const traceRows: CanvasTraceRow[] = [
    {
      label: `@${participant.login}`,
      meta: "2026",
      chip: extra?.rank
        ? `rank: #${extra.rank}`
        : participant.isTeam
          ? "team: core"
          : extra?.percentileLabel
            ? `tier: ${extra.percentileLabel.toLowerCase()}`
            : undefined,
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
      color: colorGen,
      depth: 1,
    });
  }
  if (participant.issues > 0) {
    traceRows.push({
      label: "issues-opened",
      meta: `${participant.issues} ${participant.issues === 1 ? "issue" : "issues"}`,
      color: colorTool,
      depth: 1,
    });
  }
  if (participant.discussions > 0) {
    traceRows.push({
      label: "discussions",
      meta: `${participant.discussions} ${participant.discussions === 1 ? "thread" : "threads"}`,
      color: textTertiary,
      depth: 1,
    });
  }
  if (participant.repos.length > 0) {
    traceRows.push({
      label: "repositories",
      meta: `${participant.repos.length} ${participant.repos.length === 1 ? "repo" : "repos"}`,
      color: colorSpan,
      depth: 1,
    });
    const shownRepos =
      participant.repos.length <= 3
        ? participant.repos
        : participant.repos.slice(0, 2);
    for (const repo of shownRepos) {
      traceRows.push({
        label: repo,
        color: colorTool,
        depth: 2,
      });
    }
    if (participant.repos.length > 3) {
      traceRows.push({
        label: `+${participant.repos.length - 2} more`,
        color: textTertiary,
        depth: 2,
      });
    }
  } else {
    traceRows.push({
      label: "langfuse-community",
      meta: "2026",
      color: colorSpan,
      depth: 1,
    });
  }

  let rowY = panelY + 8;
  const maxPanelY = panelY + panelH - 10;

  traceRows.forEach((row, index) => {
    const rowH = row.meta || row.chip ? 52 : 30;
    if (rowY + rowH > maxPanelY) return;

    if (row.selected) {
      ctx.fillStyle = surface1;
      ctx.fillRect(panelX + 1, rowY, panelW - 2, rowH);
    }

    // Guide rails for nested rows
    const baseLeft = panelX + 16;
    const indentStep = 24;
    if (row.depth > 0) {
      ctx.strokeStyle = lineStructure;
      ctx.lineWidth = 1.25;
      for (let level = 0; level < row.depth; level++) {
        const railX = baseLeft + level * indentStep + 5;
        let continues = false;
        for (let next = index + 1; next < traceRows.length; next++) {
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
          ctx.lineTo(railX + 14, elbowY);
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

    const iconX = baseLeft + row.depth * indentStep + 5;
    const iconY = rowY + 15;
    ctx.fillStyle = row.color;
    ctx.beginPath();
    ctx.arc(iconX, iconY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    const textX = iconX + 14;
    const maxTextW = panelX + panelW - textX - 14;
    ctx.fillStyle = textPrimary;
    ctx.font = `400 14px ${sansFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateText(ctx, row.label, maxTextW), textX, iconY + 0.5);

    if (row.meta || row.chip) {
      let curX = textX;
      const metaY = rowY + 36;
      if (row.meta) {
        ctx.fillStyle = textTertiary;
        ctx.font = `400 12px ${monoFont}`;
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
        ctx.fillStyle = "rgba(64, 61, 57, 0.10)";
        drawRoundedRect(ctx, curX, metaY - 10, chipW, 20, 4);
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
      prY + 46,
    );
  }

  // Footer strip
  const footerCenterY = bodyY + bodyH + footerH / 2 + 1;
  ctx.fillStyle = textTertiary;
  ctx.font = `400 13px ${monoFont}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("langfuse.com/wrapped", cardX + 28, footerCenterY);
  ctx.textAlign = "right";
  ctx.fillText("Langfuse Open Source", cardX + cardW - 28, footerCenterY);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `langfuse-wrapped-2026-${participant.login}.png`;
  link.click();
  URL.revokeObjectURL(url);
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
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-5">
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
                  <div className="font-analog text-[22px] sm:text-[28px] font-medium leading-none tabular-nums text-text-primary">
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
            {downloading ? "Exporting..." : "Download PNG"}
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
