import Link from "next/link";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WrappedStatTileProps {
  value: string;
  label: string;
  delta?: string;
  icon?: LucideIcon;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
}

export function WrappedStatTile({
  value,
  label,
  delta,
  icon: Icon,
  href,
  onClick,
  className,
}: WrappedStatTileProps) {
  const inner = (
    <div className="flex flex-col justify-between gap-2.5 h-full">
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
      <div className="flex items-start gap-2 text-[13px] leading-snug text-text-secondary">
        {Icon && (
          <Icon className="w-3.5 h-3.5 text-text-tertiary shrink-0 mt-0.5" />
        )}
        <span>{label}</span>
      </div>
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

  return <div className={cn("py-4 sm:py-5 h-full", className)}>{inner}</div>;
}
