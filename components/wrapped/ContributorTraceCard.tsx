"use client";

import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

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

const SHIPS_LINE = "Ships production code";

async function downloadContributorCard(
  participant: TraceParticipant,
  name: string,
) {
  const width = 1200;
  const height = 720;
  const dpr = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  ctx.fillStyle = "#f6f6f3";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#cfcfc9";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  const logo = await loadImage("/langfuse_logo.svg");
  const logoWidth = 420;
  const logoHeight = (logo.height / logo.width) * logoWidth;
  ctx.drawImage(logo, (width - logoWidth) / 2, 88, logoWidth, logoHeight);

  ctx.fillStyle = "#222220";
  ctx.textAlign = "center";
  ctx.font = "400 120px serif";
  ctx.fillText("2026", width / 2, 360);

  ctx.font = "500 36px sans-serif";
  ctx.fillText(name, width / 2, 430);
  ctx.fillStyle = "#3d3d38";
  ctx.font = "400 22px sans-serif";
  ctx.fillText(SHIPS_LINE, width / 2, 468);

  ctx.fillStyle = "#222220";
  ctx.font = "400 96px serif";
  ctx.fillText(String(participant.prs), width / 2, 600);
  ctx.fillStyle = "#6b6b66";
  ctx.font = "400 18px sans-serif";
  ctx.fillText("ships", width / 2, 636);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `langfuse-2026-${participant.login}.png`;
  link.click();
  URL.revokeObjectURL(url);
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

export function ContributorTraceCard({
  participant,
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

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadContributorCard(participant, name);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="border border-line-structure bg-surface-bg px-6 py-10 text-center sm:px-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/langfuse_logo.svg"
        alt="Langfuse"
        className="mx-auto h-14 w-auto sm:h-16"
      />
      <p className="mt-8 font-analog text-[4.25rem] leading-none text-text-primary">
        2026
      </p>
      <p className="mt-5 text-[22px] leading-snug text-text-primary">
        {name}
        <span className="text-text-secondary"> {SHIPS_LINE}</span>
      </p>
      <p className="mt-8 font-analog text-[3.5rem] leading-none tabular-nums text-text-primary">
        {participant.prs}
      </p>
      <p className="mt-1 text-[13px] text-text-tertiary">ships</p>

      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Button
          variant="primary"
          size="small"
          wrapperClassName="w-auto"
          onClick={handleDownload}
          disabled={downloading}
        >
          <Download className="w-3.5 h-3.5" />
          {downloading ? "Exporting..." : "Download card"}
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
  );
}
