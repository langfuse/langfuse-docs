import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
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
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-analog font-medium text-[28px] sm:text-[32px] leading-none tabular-nums text-text-primary">
          {value}
        </span>
        {(delta || href) && (
          <span className="inline-flex items-center gap-1 font-mono text-[11.5px] font-medium tabular-nums text-text-tertiary shrink-0">
            {delta && <span>{delta}</span>}
            {href && (
              <ArrowUpRight className="w-3.5 h-3.5 text-text-tertiary group-hover:text-text-primary transition-colors shrink-0" />
            )}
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
            "group block py-4 sm:py-5 hover:bg-surface-1/50 transition-colors no-underline h-full",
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
          "group block py-4 sm:py-5 hover:bg-surface-1/50 transition-colors no-underline h-full",
          className,
        )}
      >
        {inner}
      </Link>
    );
  }

  return <div className={cn("py-4 sm:py-5 h-full", className)}>{inner}</div>;
}
