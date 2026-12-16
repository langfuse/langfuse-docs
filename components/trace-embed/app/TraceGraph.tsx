"use client";

import { Combine, Maximize, Route, ZoomIn, ZoomOut } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  END_NODE,
  layerGraph,
  START_NODE,
  type GraphData,
  type GraphNode,
} from "./model";
import {
  cn,
  Icon,
  InsetTabs,
  TYPE_BORDER,
  TypeIcon,
  useElementWidth,
} from "./ui";

const NODE_HEIGHT = 34;
const LAYER_GAP = 86;
const MARGIN = 12;
const FIT_PADDING = 24;

export type GraphMode = "aggregated" | "expanded";

type Placed = GraphNode & { x: number; y: number; width: number };

let measureContext: CanvasRenderingContext2D | null = null;
function labelWidth(text: string, fontFamily: string) {
  measureContext ??= document.createElement("canvas").getContext("2d");
  if (!measureContext) return text.length * 7.5;
  measureContext.font = `500 12px ${fontFamily}`;
  return measureContext.measureText(text).width;
}

function layout(graph: GraphData, fontFamily: string) {
  const layers = layerGraph(graph);
  const sized = layers.map((layer) =>
    layer.map((node) => {
      const system = node.id === START_NODE || node.id === END_NODE;
      const width = Math.ceil(
        labelWidth(node.label, fontFamily) + 20 + (system ? 0 : 20),
      );
      return { node, width: Math.max(width, system ? 96 : 0) };
    }),
  );
  const rowWidths = sized.map(
    (layer) =>
      layer.reduce((sum, item) => sum + item.width, 0) +
      (layer.length - 1) * 24,
  );
  const canvasWidth = Math.max(...rowWidths) + MARGIN * 2;
  const placed: Placed[] = [];
  sized.forEach((layer, layerIndex) => {
    let x = (canvasWidth - rowWidths[layerIndex]) / 2;
    for (const item of layer) {
      placed.push({
        ...item.node,
        x,
        y: MARGIN + layerIndex * LAYER_GAP,
        width: item.width,
      });
      x += item.width + 24;
    }
  });
  const canvasHeight =
    MARGIN * 2 + (layers.length - 1) * LAYER_GAP + NODE_HEIGHT;
  return { placed, canvasWidth, canvasHeight };
}

export function TraceGraph({
  aggregated,
  expanded,
  activeNodeId,
  onSelectNode,
}: {
  aggregated: GraphData | null;
  expanded: GraphData;
  activeNodeId: { aggregated: string | null; expanded: string | null };
  onSelectNode: (node: GraphNode) => void;
}) {
  const [mode, setMode] = useState<GraphMode>(
    aggregated ? "aggregated" : "expanded",
  );
  const graph = mode === "aggregated" && aggregated ? aggregated : expanded;
  const activeId =
    mode === "aggregated" ? activeNodeId.aggregated : activeNodeId.expanded;
  const [containerRef, width] = useElementWidth<HTMLDivElement>();
  const [height, setHeight] = useState(0);
  const [fontFamily, setFontFamily] = useState("sans-serif");
  const [view, setView] = useState<{
    scale: number;
    x: number;
    y: number;
  } | null>(null);
  const drag = useRef<{
    x: number;
    y: number;
    view: { scale: number; x: number; y: number };
  } | null>(null);
  const markerId = useId().replace(/:/g, "");

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    setFontFamily(getComputedStyle(element).fontFamily);
    setHeight(element.clientHeight);
    const observer = new ResizeObserver(() => setHeight(element.clientHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [containerRef]);

  const { placed, canvasWidth, canvasHeight } = useMemo(
    () => layout(graph, fontFamily),
    [graph, fontFamily],
  );

  const fitted = useMemo(() => {
    if (!width || !height) return { scale: 1, x: 0, y: FIT_PADDING };
    const scale = Math.min(
      (width - FIT_PADDING * 2) / canvasWidth,
      (height - FIT_PADDING * 2) / canvasHeight,
      1.5,
    );
    return {
      scale,
      x: (width - canvasWidth * scale) / 2,
      y: Math.max((height - canvasHeight * scale) / 2, FIT_PADDING),
    };
  }, [width, height, canvasWidth, canvasHeight]);

  useLayoutEffect(() => setView(null), [mode, width, height]);
  const current = view ?? fitted;

  const zoomBy = (factor: number) => {
    const scale = Math.min(Math.max(current.scale * factor, 0.2), 4);
    const cx = width / 2;
    const cy = height / 2;
    setView({
      scale,
      x: cx - ((cx - current.x) * scale) / current.scale,
      y: cy - ((cy - current.y) * scale) / current.scale,
    });
  };

  const byId = new Map(placed.map((node) => [node.id, node]));
  const edges = graph.edges
    .map((edge) => ({ edge, from: byId.get(edge.from), to: byId.get(edge.to) }))
    .filter(
      (
        e,
      ): e is { edge: GraphData["edges"][number]; from: Placed; to: Placed } =>
        !!e.from && !!e.to,
    );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button,[role=button]")) return;
    drag.current = { x: event.clientX, y: event.clientY, view: current };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    setView({
      scale: start.view.scale,
      x: start.view.x + event.clientX - start.x,
      y: start.view.y + event.clientY - start.y,
    });
  };

  return (
    <div
      ref={containerRef}
      className="@container/graphcanvas relative h-full w-full"
    >
      <div
        role="group"
        aria-label="Trace agent graph"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        className="bg-background/50 relative h-full w-full cursor-grab touch-none overflow-hidden active:cursor-grabbing"
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: canvasWidth,
            height: canvasHeight,
            transform: `translate(${current.x}px, ${current.y}px) scale(${current.scale})`,
          }}
        >
          <svg
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
            width={canvasWidth}
            height={canvasHeight}
          >
            <defs>
              <marker
                id={`${markerId}-idle`}
                viewBox="0 0 8 8"
                markerWidth={8}
                markerHeight={8}
                refX={7}
                refY={4}
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path
                  d="M0,0 L8,4 L0,8 Z"
                  className="fill-muted-foreground/50"
                />
              </marker>
              <marker
                id={`${markerId}-active`}
                viewBox="0 0 8 8"
                markerWidth={8}
                markerHeight={8}
                refX={7}
                refY={4}
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M0,0 L8,4 L0,8 Z" className="fill-primary" />
              </marker>
            </defs>
            {edges.map(({ edge, from, to }) => {
              const active =
                !!activeId && (edge.from === activeId || edge.to === activeId);
              const x1 = from.x + from.width / 2;
              const y1 = from.y + NODE_HEIGHT;
              const x2 = to.x + to.width / 2;
              const y2 = to.y;
              const mid = (y1 + y2) / 2;
              const d =
                Math.abs(x1 - x2) < 0.5
                  ? `M${x1},${y1} L${x2},${y2}`
                  : `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`;
              return (
                <path
                  key={`${edge.from}-${edge.to}`}
                  d={d}
                  className={cn(
                    "fill-none",
                    active ? "stroke-primary" : "stroke-muted-foreground/40",
                  )}
                  style={{ strokeWidth: active ? 2 : 1.5 }}
                  markerEnd={`url(#${markerId}-${active ? "active" : "idle"})`}
                />
              );
            })}
          </svg>
          {placed.map((node) => {
            const isStart = node.id === START_NODE;
            const isEnd = node.id === END_NODE;
            const selected = node.id === activeId;
            return (
              <div
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`${node.type} ${node.label}`}
                onClick={() => onSelectNode(node)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ")
                    onSelectNode(node);
                }}
                className={cn(
                  "absolute flex items-center justify-center gap-1.5 overflow-hidden rounded-md px-2 text-xs font-bold transition-[box-shadow] select-none",
                  "hover:ring-ring/40 focus-visible:ring-ring cursor-pointer hover:ring-2 focus-visible:ring-2 focus-visible:outline-none",
                  selected && "ring-ring ring-2 ring-offset-1",
                  isStart
                    ? "border-graph-start-border bg-graph-start border-2 text-on-fill"
                    : isEnd
                      ? "border-graph-end-border bg-graph-end border-2 text-on-fill"
                      : cn(
                          "bg-background text-foreground border-2",
                          TYPE_BORDER[node.type] ?? TYPE_BORDER.SPAN,
                        ),
                )}
                style={{
                  left: node.x,
                  top: node.y,
                  width: node.width,
                  height: NODE_HEIGHT,
                }}
              >
                {isStart || isEnd ? null : <TypeIcon type={node.type} />}
                <span className="min-w-0 truncate" title={node.label}>
                  {node.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="bg-background/80 absolute top-2 left-2 z-10 rounded-md backdrop-blur">
        <InsetTabs
          label="Graph view mode"
          value={mode}
          size="sm"
          onChange={setMode}
          options={[
            {
              value: "aggregated",
              label: "Aggregated",
              icon: <Icon icon={Combine} />,
              disabled: !aggregated,
            },
            {
              value: "expanded",
              label: "Expanded",
              icon: <Icon icon={Route} />,
            },
          ]}
        />
      </div>
      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
        {[
          { label: "Zoom in", icon: ZoomIn, onClick: () => zoomBy(1.2) },
          { label: "Zoom out", icon: ZoomOut, onClick: () => zoomBy(1 / 1.2) },
          {
            label: "Fit to view",
            icon: Maximize,
            onClick: () => setView(null),
          },
        ].map((control) => (
          <button
            key={control.label}
            type="button"
            title={control.label}
            aria-label={control.label}
            onClick={control.onClick}
            className="border-border-contrast hover:bg-accent hover:text-accent-foreground bg-background/80 inline-flex h-7 w-7 items-center justify-center rounded-md border text-sm whitespace-nowrap backdrop-blur transition-colors"
          >
            <Icon icon={control.icon} />
          </button>
        ))}
      </div>
    </div>
  );
}
