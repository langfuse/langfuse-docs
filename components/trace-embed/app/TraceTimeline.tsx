"use client";

import { Minus, Move, Plus, Scan } from "lucide-react";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  formatCostExact,
  formatDuration,
  typeLabel,
  type TraceNode,
} from "./model";
import { cn, Icon, Switch, TYPE_BAR, TypeIcon, useElementWidth } from "./ui";

const ROW_HEIGHT = 26;
const INDENT = 14;
const MIN_TICK_SPACING = 55;
const MAX_ZOOM = 64;

type Row = {
  node: TraceNode;
  ancestorsHaveNext: boolean[];
  isLast: boolean;
  lane: TraceNode[];
};

function treeRows(root: TraceNode): Row[] {
  const rows: Row[] = [];
  const visit = (
    node: TraceNode,
    ancestorsHaveNext: boolean[],
    isLast: boolean,
  ) => {
    rows.push({ node, ancestorsHaveNext, isLast, lane: [node] });
    node.children.forEach((child, index) =>
      visit(
        child,
        node === root ? [] : [...ancestorsHaveNext, !isLast],
        index === node.children.length - 1,
      ),
    );
  };
  visit(root, [], true);
  return rows;
}

/** Packed layout: observations share a row when their time ranges do not overlap. */
function packedRows(root: TraceNode): Row[] {
  const lanes: TraceNode[][] = [];
  const all = treeRows(root).map((row) => row.node);
  for (const node of all) {
    const lane = lanes.find((candidate) =>
      candidate.every(
        (other) => other.endMs <= node.startMs || node.endMs <= other.startMs,
      ),
    );
    if (lane) lane.push(node);
    else lanes.push([node]);
  }
  return lanes.map((lane) => ({
    node: lane[0],
    ancestorsHaveNext: [],
    isLast: true,
    lane,
  }));
}

function tickStep(totalMs: number, trackPx: number) {
  for (let magnitude = 1; magnitude < 1e9; magnitude *= 10) {
    for (const factor of [1, 2, 5]) {
      const step = factor * magnitude;
      if ((step / totalMs) * trackPx >= MIN_TICK_SPACING) return step;
    }
  }
  return totalMs;
}

let measureContext: CanvasRenderingContext2D | null = null;
function textWidth(text: string, fontFamily: string) {
  measureContext ??= document.createElement("canvas").getContext("2d");
  if (!measureContext) return text.length * 6.5;
  measureContext.font = `11px ${fontFamily}`;
  return measureContext.measureText(text).width;
}

function ToolbarButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="hover:bg-muted flex h-6 min-w-6 shrink-0 items-center justify-center gap-1 rounded-sm px-1 disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function TraceTimeline({
  root,
  selectedId,
  onSelect,
  compact,
}: {
  root: TraceNode;
  selectedId: string;
  onSelect: (id: string) => void;
  compact: boolean;
}) {
  const [containerRef, width] = useElementWidth<HTMLDivElement>();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState(0);
  const [packed, setPacked] = useState(false);
  const [showLabels, setShowLabels] = useState(!compact);
  const [hover, setHover] = useState<{
    node: TraceNode;
    x: number;
    y: number;
  } | null>(null);
  const [fontFamily, setFontFamily] = useState("sans-serif");
  const drag = useRef<{ x: number; pan: number } | null>(null);

  useLayoutEffect(() => {
    if (containerRef.current) {
      setFontFamily(getComputedStyle(containerRef.current).fontFamily);
    }
  }, [containerRef]);

  useLayoutEffect(() => setShowLabels(!compact), [compact]);

  const rows = useMemo(
    () => (packed ? packedRows(root) : treeRows(root)),
    [root, packed],
  );

  const labelWidth = showLabels && !packed ? width * 0.38 : compact ? 18 : 0;
  const trackWidth = Math.max(width - labelWidth, 1);
  const contentWidth = trackWidth * zoom;
  const totalMs = Math.max(root.endMs - root.startMs, 1);
  const maxPan = Math.max(contentWidth - trackWidth, 0);
  const offset = Math.min(pan, maxPan);
  const toX = (ms: number) =>
    ((ms - root.startMs) / totalMs) * contentWidth - offset;
  const step = tickStep(totalMs / zoom, trackWidth);
  const ticks: number[] = [];
  for (let t = 0; t <= totalMs + 0.5; t += step) ticks.push(t);

  const zoomTo = (next: number) => {
    const clamped = Math.min(Math.max(next, 1), MAX_ZOOM);
    const center = (offset + trackWidth / 2) / contentWidth;
    setZoom(clamped);
    setPan(Math.max(center * trackWidth * clamped - trackWidth / 2, 0));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (zoom === 1) return;
    drag.current = { x: event.clientX, pan: offset };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const next = drag.current.pan - (event.clientX - drag.current.x);
    setPan(Math.min(Math.max(next, 0), maxPan));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const selectedRow = rows.findIndex((row) =>
    row.lane.some((node) => node.id === selectedId),
  );

  return (
    <div
      ref={containerRef}
      className="bg-background text-foreground relative flex h-full flex-col overflow-hidden select-none"
    >
      <div className="border-border flex h-8 shrink-0 items-center gap-1 border-b px-1.5">
        <ToolbarButton
          label="Zoom out"
          onClick={() => zoomTo(zoom / 2)}
          disabled={zoom <= 1}
        >
          <Icon icon={Minus} />
        </ToolbarButton>
        <ToolbarButton
          label="Zoom in"
          onClick={() => zoomTo(zoom * 2)}
          disabled={zoom >= MAX_ZOOM}
        >
          <Icon icon={Plus} />
        </ToolbarButton>
        {compact ? (
          <ToolbarButton
            label={showLabels ? "Hide labels" : "Show labels"}
            onClick={() => setShowLabels((value) => !value)}
          >
            <Icon icon={Move} />
            <span className="text-sm">
              {showLabels ? "Hide labels" : "Show labels"}
            </span>
          </ToolbarButton>
        ) : (
          <ToolbarButton
            label={zoom === 1 ? "Whole trace already fits" : "Fit whole trace"}
            onClick={() => {
              setZoom(1);
              setPan(0);
            }}
            disabled={zoom === 1}
          >
            <Icon icon={Scan} />
          </ToolbarButton>
        )}
        <label className="ml-auto flex shrink-0 items-center gap-1.5 pr-1">
          <span className="text-muted-foreground text-xs">Packed</span>
          <Switch checked={packed} onChange={setPacked} label="Packed layout" />
        </label>
      </div>

      <div className="border-border relative h-4 shrink-0 border-b">
        <div
          className="absolute inset-y-0 overflow-hidden"
          style={{ left: labelWidth, width: trackWidth }}
        >
          {ticks.map((t) => (
            <div
              key={t}
              className="border-border-contrast absolute inset-y-0 border-l"
              style={{ left: (t / totalMs) * contentWidth - offset }}
            >
              <span
                className="text-muted-foreground absolute whitespace-nowrap"
                style={{ left: 4, top: 0, fontSize: 9 }}
              >
                {formatDuration(t)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="scrollbar-visible relative min-h-0 flex-1 cursor-default overflow-x-hidden overflow-y-auto"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => setHover(null)}
      >
        <div className="relative" style={{ height: rows.length * ROW_HEIGHT }}>
          {selectedRow >= 0 ? (
            <div
              className="bg-muted pointer-events-none absolute inset-x-0"
              style={{ top: selectedRow * ROW_HEIGHT, height: ROW_HEIGHT }}
            />
          ) : null}
          <div
            className="pointer-events-none absolute inset-y-0 overflow-hidden"
            style={{ left: labelWidth, width: trackWidth }}
          >
            {ticks.map((t) => (
              <div
                key={t}
                className="border-border/40 absolute inset-y-0 border-l"
                style={{ left: (t / totalMs) * contentWidth - offset }}
              />
            ))}
          </div>
          {rows.map((row, index) => (
            <div
              key={row.node.id}
              className="absolute inset-x-0"
              style={{ top: index * ROW_HEIGHT, height: ROW_HEIGHT }}
            >
              {labelWidth > 0 ? (
                <div
                  className="absolute inset-y-0 overflow-hidden"
                  style={{ width: labelWidth }}
                >
                  {showLabels && !packed ? (
                    <RowLabel row={row} onSelect={onSelect} />
                  ) : (
                    <span
                      className={cn(
                        "absolute size-1 rounded-[1px]",
                        TYPE_BAR[row.node.type]?.selected.split(" ")[0] ??
                          "bg-observation-span",
                      )}
                      style={{ left: 6, top: ROW_HEIGHT / 2 - 2 }}
                    />
                  )}
                </div>
              ) : null}
              <div
                className="absolute inset-y-0 overflow-hidden"
                style={{ left: labelWidth, width: trackWidth }}
              >
                {row.lane.map((node) => (
                  <Bar
                    key={node.id}
                    node={node}
                    left={toX(node.startMs)}
                    right={toX(node.endMs)}
                    trackWidth={trackWidth}
                    selected={node.id === selectedId}
                    withName={packed}
                    fontFamily={fontFamily}
                    onSelect={onSelect}
                    onHover={(x, y) =>
                      setHover(
                        x < 0 ? null : { node, x, y: index * ROW_HEIGHT + y },
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        {hover ? <HoverCard hover={hover} labelWidth={labelWidth} /> : null}
      </div>
    </div>
  );
}

function RowLabel({
  row,
  onSelect,
}: {
  row: Row;
  onSelect: (id: string) => void;
}) {
  const { node, ancestorsHaveNext, isLast } = row;
  const depth = node.depth;
  const hasChildren = node.children.length > 0;
  const guide = (level: number) => 14 + level * INDENT;
  return (
    <>
      {ancestorsHaveNext.map((hasNext, level) =>
        hasNext ? (
          <div
            key={level}
            className="bg-border-contrast absolute inset-y-0 w-px"
            style={{ left: guide(level) }}
          />
        ) : null,
      )}
      {depth > 0 && !isLast ? (
        <div
          className="bg-border-contrast absolute inset-y-0 w-px"
          style={{ left: guide(depth - 1) }}
        />
      ) : null}
      {depth > 0 ? (
        <div
          className="border-border-contrast absolute top-0 rounded-bl-md border-b border-l mask-r-from-40%"
          style={{
            left: guide(depth - 1),
            height: "calc(50% + 0.5px)",
            width: 7,
          }}
        />
      ) : null}
      {hasChildren ? (
        <div
          className="bg-border-contrast absolute bottom-0 w-px mask-t-from-[calc(100%-var(--spacing)*2)]"
          style={{ left: guide(depth), top: "calc(50% + 7px)" }}
        />
      ) : null}
      <button
        type="button"
        onClick={() => onSelect(node.id)}
        className="absolute flex items-center gap-1 overflow-hidden text-left"
        style={{ left: 8 + depth * INDENT, right: 2, top: 5, height: 16 }}
      >
        <span className="shrink-0">
          <TypeIcon type={node.type} />
        </span>
        <span className="text-foreground truncate text-xs" title={node.name}>
          {node.name}
        </span>
      </button>
    </>
  );
}

function Bar({
  node,
  left,
  right,
  trackWidth,
  selected,
  withName,
  fontFamily,
  onSelect,
  onHover,
}: {
  node: TraceNode;
  left: number;
  right: number;
  trackWidth: number;
  selected: boolean;
  withName: boolean;
  fontFamily: string;
  onSelect: (id: string) => void;
  onHover: (x: number, y: number) => void;
}) {
  const width = Math.max(right - left, 4);
  const styles = TYPE_BAR[node.type] ?? TYPE_BAR.SPAN;
  const parts = [
    withName ? node.name : null,
    formatDuration(node.endMs - node.startMs),
    node.subtreeCost ? formatCostExact(node.subtreeCost) : null,
  ].filter((part): part is string => !!part);
  const labelWidth =
    parts.reduce((sum, part) => sum + textWidth(part, fontFamily), 0) +
    (parts.length - 1) * 8;
  const visibleLeft = Math.max(left, 0);
  const visibleRight = Math.min(left + width, trackWidth);
  let placement: "inside" | "right" | "left";
  if (trackWidth - (left + width + 6) >= labelWidth) placement = "right";
  else if (visibleRight - visibleLeft >= labelWidth + 8) placement = "inside";
  else placement = "left";
  const labelStyle =
    placement === "inside"
      ? { left: visibleLeft + 4, maxWidth: visibleRight - visibleLeft - 8 }
      : placement === "right"
        ? { left: left + width + 6, maxWidth: trackWidth - (left + width + 6) }
        : {
            right: Math.max(trackWidth - left + 6, 10),
            maxWidth: Math.max(left - 6, 0),
          };
  const textClass =
    placement === "inside" ? "text-foreground" : "text-muted-foreground";
  return (
    <>
      <div
        role="button"
        tabIndex={-1}
        aria-label={`${node.name}: ${parts.join(" ")}`}
        onClick={() => onSelect(node.id)}
        onPointerMove={(event) => {
          const box =
            event.currentTarget.parentElement!.getBoundingClientRect();
          onHover(event.clientX - box.left, event.clientY - box.top);
        }}
        onPointerLeave={() => onHover(-1, 0)}
        className={cn(
          "absolute cursor-pointer rounded-[1px]",
          selected ? styles.selected : styles.bar,
        )}
        style={{ left, width, top: 4, height: 18 }}
      />
      <div
        className="pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center gap-2 overflow-hidden whitespace-nowrap"
        style={{ ...labelStyle, fontSize: 11 }}
      >
        {parts.map((part, index) => (
          <span
            key={index}
            className={cn(textClass, index === 0 && withName && "truncate")}
          >
            {part}
          </span>
        ))}
      </div>
    </>
  );
}

function HoverCard({
  hover,
  labelWidth,
}: {
  hover: { node: TraceNode; x: number; y: number };
  labelWidth: number;
}) {
  const { node } = hover;
  return (
    <div
      role="tooltip"
      className="bg-popover text-popover-foreground pointer-events-none absolute z-50 rounded-md border px-3 py-2 text-xs shadow-md"
      style={{
        left: Math.max(labelWidth + hover.x - 80, 8),
        top: hover.y + 16,
      }}
    >
      <div className="flex items-center gap-1.5 font-bold">
        <TypeIcon type={node.type} size="sm" />
        <span>{node.name}</span>
      </div>
      <div className="text-muted-foreground mt-0.5">{typeLabel(node.type)}</div>
      <div className="mt-1 grid grid-cols-[auto_auto] gap-x-3 font-mono">
        <span className="text-muted-foreground">Duration</span>
        <span>{formatDuration(node.endMs - node.startMs)}</span>
        {node.subtreeCost ? (
          <>
            <span className="text-muted-foreground">Cost</span>
            <span>{formatCostExact(node.subtreeCost)}</span>
          </>
        ) : null}
      </div>
    </div>
  );
}
