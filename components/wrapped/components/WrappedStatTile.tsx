"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WrappedStatTileProps {
  value: string;
  label: string;
  delta?: string;
  hoverFact?: string;
  icon?: LucideIcon;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
}

export function WrappedStatTile({
  value,
  label,
  delta,
  hoverFact,
  icon: Icon,
  href,
  onClick,
  className,
}: WrappedStatTileProps) {
  const [pinned, setPinned] = useState(false);

  const inner = (
    <div className="flex flex-col gap-2.5 h-full">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1.5">
          <span className="font-sans font-semibold text-[28px] sm:text-[32px] leading-none tracking-tight tabular-nums text-text-primary">
            {value}
          </span>
          {delta && (
            <span className="font-mono text-[11.5px] font-medium tabular-nums text-text-tertiary">
              {delta}
            </span>
          )}
        </div>
        {hoverFact && (
          <Info
            aria-hidden="true"
            className={cn(
              "w-3.5 h-3.5 shrink-0 mt-0.5 transition-colors",
              pinned
                ? "text-text-primary"
                : "text-text-tertiary/60 group-hover:text-text-primary group-focus-within:text-text-primary",
            )}
          />
        )}
      </div>

      {hoverFact ? (
        <div className="grid text-[13px] leading-snug">
          <div
            className={cn(
              "col-start-1 row-start-1 flex items-start gap-2 text-text-secondary",
              pinned
                ? "opacity-0"
                : "group-hover:opacity-0 group-focus-within:opacity-0",
            )}
          >
            {Icon && (
              <Icon className="w-3.5 h-3.5 text-text-tertiary shrink-0 mt-0.5" />
            )}
            <span>{label}</span>
          </div>
          <div
            className={cn(
              "col-start-1 row-start-1 flex items-start gap-2 font-medium text-text-primary",
              pinned
                ? "opacity-100"
                : "opacity-0 pointer-events-none group-hover:opacity-100 group-focus-within:opacity-100",
            )}
          >
            <Sparkles className="w-3.5 h-3.5 text-text-primary shrink-0 mt-0.5" />
            <span>{hoverFact}</span>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2 text-[13px] leading-snug text-text-secondary">
          {Icon && (
            <Icon className="w-3.5 h-3.5 text-text-tertiary shrink-0 mt-0.5" />
          )}
          <span>{label}</span>
        </div>
      )}
    </div>
  );

  if (href) {
    if (href.startsWith("#")) {
      return (
        <a
          href={href}
          onClick={onClick}
          className={cn(
            "group relative block py-4 sm:py-5 hover:bg-surface-1/50 corner-box-corners--hover transition-colors no-underline h-full",
            className,
          )}
        >
          {inner}
        </a>
      );
    }
    return (
      <Link
        href={href}
        className={cn(
          "group relative block py-4 sm:py-5 hover:bg-surface-1/50 corner-box-corners--hover transition-colors no-underline h-full",
          className,
        )}
      >
        {inner}
      </Link>
    );
  }

  if (hoverFact) {
    return (
      <div
        tabIndex={0}
        onClick={() => setPinned((p) => !p)}
        onMouseLeave={() => setPinned(false)}
        className={cn(
          "group relative py-4 sm:py-5 hover:bg-surface-1/50 focus-visible:bg-surface-1/50 corner-box-corners--hover transition-colors cursor-default outline-none h-full",
          pinned && "bg-surface-1/50 corner-box-corners-flush",
          className,
        )}
      >
        {inner}
      </div>
    );
  }

  return <div className={cn("py-4 sm:py-5 h-full", className)}>{inner}</div>;
}
