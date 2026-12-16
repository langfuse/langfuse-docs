"use client";

import {
  Bot,
  CircleDot,
  Clock,
  Fan,
  Layers3,
  Link,
  ListTree,
  MoveHorizontal,
  Search,
  ShieldCheck,
  WandSparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from "react";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const ICON_SIZES = { sm: 12, base: 14, lg: 20, xl: 28 } as const;
export type IconSize = keyof typeof ICON_SIZES;

export function Icon({
  icon: Glyph,
  size = "base",
  className,
}: {
  icon: LucideIcon;
  size?: IconSize;
  className?: string;
}) {
  return (
    <Glyph
      aria-hidden="true"
      width={ICON_SIZES[size]}
      height={ICON_SIZES[size]}
      strokeWidth={2}
      className={className}
      style={{ flexShrink: 0 }}
    />
  );
}

const TYPE_ICONS: Record<string, LucideIcon> = {
  TRACE: ListTree,
  GENERATION: Fan,
  EVENT: CircleDot,
  SPAN: MoveHorizontal,
  AGENT: Bot,
  TOOL: Wrench,
  CHAIN: Link,
  RETRIEVER: Search,
  EMBEDDING: Layers3,
  GUARDRAIL: ShieldCheck,
  SESSION: Clock,
  EVALUATOR: WandSparkles,
};

const TYPE_LINE: Record<string, string> = {
  TRACE: "text-observation-trace-line",
  GENERATION: "text-observation-generation-line",
  EVENT: "text-observation-event-line",
  SPAN: "text-observation-span-line",
  AGENT: "text-observation-agent-line",
  TOOL: "text-observation-tool-line",
  CHAIN: "text-observation-chain-line",
  RETRIEVER: "text-observation-retriever-line",
  EMBEDDING: "text-observation-embedding-line",
  GUARDRAIL: "text-observation-guardrail-line",
  SESSION: "text-primary-accent",
  EVALUATOR: "text-observation-evaluator-line",
};

const TYPE_FILL: Record<string, string> = {
  TRACE: "bg-observation-trace-fill",
  GENERATION: "bg-observation-generation-fill",
  EVENT: "bg-observation-event-fill",
  SPAN: "bg-observation-span-fill",
  AGENT: "bg-observation-agent-fill",
  TOOL: "bg-observation-tool-fill",
  CHAIN: "bg-observation-chain-fill",
  RETRIEVER: "bg-observation-retriever-fill",
  EMBEDDING: "bg-observation-embedding-fill",
  GUARDRAIL: "bg-observation-guardrail-fill",
  SESSION: "bg-primary-accent-fill",
  EVALUATOR: "bg-observation-evaluator-fill",
};

/** Timeline bars and graph borders, keyed by observation type. */
export const TYPE_BAR: Record<string, { bar: string; selected: string }> = {
  GENERATION: {
    bar: "bg-observation-generation/50",
    selected:
      "bg-observation-generation ring-1 ring-inset ring-observation-generation-fill",
  },
  SPAN: {
    bar: "bg-observation-span/50",
    selected:
      "bg-observation-span ring-1 ring-inset ring-observation-span-fill",
  },
  EVENT: {
    bar: "bg-observation-event/50",
    selected:
      "bg-observation-event ring-1 ring-inset ring-observation-event-fill",
  },
  AGENT: {
    bar: "bg-observation-agent/50",
    selected:
      "bg-observation-agent ring-1 ring-inset ring-observation-agent-fill",
  },
  TOOL: {
    bar: "bg-observation-tool/50",
    selected:
      "bg-observation-tool ring-1 ring-inset ring-observation-tool-fill",
  },
  CHAIN: {
    bar: "bg-observation-chain/50",
    selected:
      "bg-observation-chain ring-1 ring-inset ring-observation-chain-fill",
  },
  RETRIEVER: {
    bar: "bg-observation-retriever/50",
    selected:
      "bg-observation-retriever ring-1 ring-inset ring-observation-retriever-fill",
  },
  EMBEDDING: {
    bar: "bg-observation-embedding/50",
    selected:
      "bg-observation-embedding ring-1 ring-inset ring-observation-embedding-fill",
  },
  GUARDRAIL: {
    bar: "bg-observation-guardrail/50",
    selected:
      "bg-observation-guardrail ring-1 ring-inset ring-observation-guardrail-fill",
  },
  EVALUATOR: {
    bar: "bg-observation-evaluator/50",
    selected:
      "bg-observation-evaluator ring-1 ring-inset ring-observation-evaluator-fill",
  },
};

export const TYPE_BORDER: Record<string, string> = {
  GENERATION: "border-observation-generation-line",
  SPAN: "border-observation-span-line",
  EVENT: "border-observation-event-line",
  AGENT: "border-observation-agent-line",
  TOOL: "border-observation-tool-line",
  CHAIN: "border-observation-chain-line",
  RETRIEVER: "border-observation-retriever-line",
  EMBEDDING: "border-observation-embedding-line",
  GUARDRAIL: "border-observation-guardrail-line",
  EVALUATOR: "border-observation-evaluator-line",
};

export function typeIcon(type: string) {
  return TYPE_ICONS[type] ?? MoveHorizontal;
}

export function TypeIcon({
  type,
  size = "base",
  className,
}: {
  type: string;
  size?: IconSize;
  className?: string;
}) {
  return (
    <Icon
      icon={typeIcon(type)}
      size={size}
      className={cn(TYPE_LINE[type] ?? TYPE_LINE.SPAN, className)}
    />
  );
}

export function TypeTile({
  type,
  label,
  small = false,
}: {
  type: string;
  label: string;
  small?: boolean;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-sm",
        small ? "size-4" : "size-6",
        TYPE_FILL[type] ?? TYPE_FILL.SPAN,
      )}
    >
      <Icon
        icon={typeIcon(type)}
        size={small ? "sm" : "base"}
        className="text-on-fill"
      />
    </span>
  );
}

const buttonBase =
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm transition-colors focus-visible:ring-3 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Header actions of the app. They are shown as in Langfuse but do nothing in
 * the embed: there is no project to add to, annotate, or comment on.
 */
export function ActionButton({
  icon,
  label,
  showLabel = false,
}: {
  icon: LucideIcon;
  label: string;
  showLabel?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        buttonBase,
        "hover:bg-accent focus-visible:inset-ring focus-visible:inset-ring-foreground/40 focus-visible:ring-foreground/10 text-foreground-secondary hover:text-foreground-secondary relative h-7 overflow-visible",
        showLabel ? "w-auto gap-1.5 px-2.5" : "w-7",
      )}
    >
      <Icon icon={icon} />
      {showLabel ? label : null}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  className,
  pressed,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        buttonBase,
        "hover:bg-accent hover:text-accent-foreground focus-visible:inset-ring focus-visible:inset-ring-foreground/40 focus-visible:ring-foreground/10 h-7 w-7 shrink-0",
        className,
      )}
    >
      <Icon icon={icon} />
    </button>
  );
}

const triggerBase =
  "group/tab ring-offset-background focus-visible:ring-ring data-[state=active]:text-foreground inline-flex h-full items-center justify-center gap-1.5 font-bold leading-none whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

export type TabOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  title?: string;
};

/** `Tabs.List variant="inset"` from the app's design system. */
export function InsetTabs<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "md",
}: {
  label: string;
  value: T;
  options: TabOption<T>[];
  onChange: (value: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "bg-control-track/60 dark:bg-muted text-foreground-tertiary relative isolate inline-flex items-center justify-center rounded-md p-0.5",
        size === "sm" ? "h-6" : "h-8",
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            data-state={active ? "active" : "inactive"}
            aria-disabled={option.disabled || undefined}
            title={option.title ?? option.label}
            onClick={() => !option.disabled && onChange(option.value)}
            className={cn(
              triggerBase,
              "relative z-1 min-w-0 rounded-sm dark:data-[state=active]:text-primary",
              size === "sm" ? "px-2 text-xs" : "px-4 text-sm",
              active &&
                "bg-background dark:bg-control-track shadow-sm dark:shadow-none",
              option.disabled && "cursor-not-allowed opacity-50",
            )}
          >
            {option.icon}
            <span className="min-w-0 truncate leading-normal">
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** `Tabs.List variant="underline"` from the app's design system. */
export function UnderlineTabs<T extends string>({
  label,
  value,
  options,
  onChange,
  fill = false,
}: {
  label: string;
  value: T;
  options: TabOption<T>[];
  onChange: (value: T) => void;
  fill?: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "flex h-9 shrink-0 items-center justify-start",
        fill && "grid auto-cols-fr grid-flow-col",
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            data-state={active ? "active" : "inactive"}
            title={option.title ?? option.label}
            onClick={() => onChange(option.value)}
            className={cn(
              triggerBase,
              "text-muted-foreground data-[state=active]:border-foreground-secondary rounded-none border-b-2 border-transparent bg-transparent px-4 text-sm",
            )}
          >
            <span className="min-w-0 truncate leading-normal">
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const metricClass =
  "group/metric inline-flex w-fit max-w-full min-w-0 shrink-0 items-center font-mono text-xs font-normal text-foreground-secondary gap-1.5 leading-none h-5.25";

export function Metric({
  children,
  title,
  dotted = false,
  trailing,
}: {
  children: ReactNode;
  title?: string;
  dotted?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <span className={metricClass}>
      <span
        title={title}
        className={cn(
          "py-0.5 text-ellipsis whitespace-nowrap",
          dotted ? "underline-dotted overflow-clip" : "overflow-x-clip",
        )}
      >
        {children}
      </span>
      {trailing}
    </span>
  );
}

export function Chip({
  children,
  title,
}: {
  children: ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className="group/badge border-transparent bg-foreground/5 text-foreground-secondary dark:bg-foreground/10 inline-flex h-4.75 w-fit max-w-full min-w-0 shrink-0 items-center gap-1 rounded-sm border px-1.5 font-mono text-xs leading-none font-normal"
    >
      {children}
    </span>
  );
}

/**
 * The app's metric row: items that do not fit collapse into a "+N" chip.
 */
export function MetricRow({
  items,
  className,
}: {
  items: { key: string; node: ReactNode; tight?: boolean }[];
  className?: string;
}) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(items.length);

  useLayoutEffect(() => {
    const row = measureRef.current;
    if (!row) return;
    const update = () => {
      const available = row.parentElement?.clientWidth ?? row.clientWidth;
      const children = [...row.children] as HTMLElement[];
      const chipWidth = 40;
      let used = 0;
      let count = 0;
      for (const [index, child] of children.entries()) {
        const gap =
          index === 0
            ? 0
            : items[index - 1]?.tight && items[index]?.tight
              ? 4
              : 16;
        const width = child.offsetWidth + gap;
        const reserve = index < children.length - 1 ? chipWidth : 0;
        if (used + width + reserve > available) break;
        used += width;
        count += 1;
      }
      setVisible(Math.max(1, count));
    };
    update();
    const observer = new ResizeObserver(update);
    if (row.parentElement) observer.observe(row.parentElement);
    return () => observer.disconnect();
  }, [items]);

  const hidden = items.length - visible;
  return (
    <div
      role="group"
      aria-label="Entity metrics"
      className={cn(
        "flex min-h-8 min-w-0 items-center px-4 pt-0 pb-2",
        className,
      )}
    >
      <div className="relative grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden">
        <div
          ref={measureRef}
          aria-hidden="true"
          className="invisible relative col-start-1 row-start-1 flex h-0 items-center gap-4"
        >
          {items.map((item) => (
            <span
              key={item.key}
              data-tight={item.tight ? "" : undefined}
              className="flex shrink-0 items-center [[data-tight]+&]:-ml-3"
            >
              {item.node}
            </span>
          ))}
        </div>
        <div className="col-start-1 row-start-1 flex min-w-0 items-center justify-start gap-4">
          {items.slice(0, visible).map((item) => (
            <span
              key={item.key}
              data-tight={item.tight ? "" : undefined}
              className="flex min-w-0 shrink-0 items-center [[data-tight]+&]:-ml-3"
            >
              {item.node}
            </span>
          ))}
          {hidden > 0 ? (
            <Chip title={`${hidden} more`}>
              <span className="py-0.5">+{hidden}</span>
            </Chip>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-state={checked ? "checked" : "unchecked"}
      onClick={() => onChange?.(!checked)}
      className="peer focus-visible:ring-ring focus-visible:ring-offset-background data-[state=checked]:bg-control-fill data-[state=unchecked]:bg-control-track inline-flex h-4 w-7 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <span
        data-state={checked ? "checked" : "unchecked"}
        className="bg-background dark:data-[state=unchecked]:bg-muted-foreground pointer-events-none block h-3 w-3 rounded-full shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-3 data-[state=unchecked]:translate-x-0"
      />
    </button>
  );
}

/** Fires once the element's width is known and whenever it changes. */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}
