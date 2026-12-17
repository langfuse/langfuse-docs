"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Clock,
  Download,
  EllipsisVertical,
  ExternalLink,
  FoldVertical,
  ListTree,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings2,
  SquarePen,
  UnfoldVertical,
} from "lucide-react";
import {
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { TraceEmbedData } from "@/lib/trace-embed/public-trace";
import {
  buildAggregatedGraph,
  buildExpandedGraph,
  buildTraceTree,
  buildTranscript,
  findNode,
  flattenTree,
  formatCostExact,
  formatCostShort,
  formatNumber,
  formatScoreValue,
  formatSeconds,
  hasLanggraphData,
  langgraphNodeOf,
  type GraphNode,
} from "./model";
import { MessagesView } from "./MessagesView";
import {
  ObservationDetail,
  ScoreChip,
  detailMetrics,
} from "./ObservationDetail";
import { TraceGraph } from "./TraceGraph";
import { TraceTimeline } from "./TraceTimeline";
import { TraceTree } from "./TraceTree";
import {
  ActionButton,
  Chip,
  Icon,
  IconButton,
  InsetTabs,
  Metric,
  MetricRow,
  Switch,
  TypeTile,
  UnderlineTabs,
  cn,
  useElementWidth,
} from "./ui";

type NavView = "tree" | "timeline" | "graph";
type MobileTab = NavView | "data";

/** Below this embed width the view switches to the app's narrow layout. */
export const COMPACT_WIDTH = 640;
const MIN_PANE = 260;

function HiddenNotice({
  count,
  onShowAll,
}: {
  count: number;
  onShowAll: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-end gap-1 border-b px-4 py-1">
      <span className="text-muted-foreground flex flex-col gap-1 text-xs sm:flex-row">
        <p>
          {count} hidden {count === 1 ? "observation" : "observations"} below
          DEFAULT level.
        </p>
        <button
          type="button"
          aria-label="Show all"
          onClick={onShowAll}
          className="text-muted-foreground hover:text-foreground inline-flex h-auto items-center justify-center gap-1.5 rounded-md px-0 py-0 whitespace-nowrap underline transition-colors"
        >
          Show all
        </button>
      </span>
    </div>
  );
}

function MenuButton({
  icon,
  label,
  children,
}: {
  icon: typeof Settings2;
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <IconButton
        icon={icon}
        label={label}
        pressed={open}
        onClick={() => setOpen((o) => !o)}
      />
      {open ? (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="bg-popover text-popover-foreground absolute top-9 right-3 z-30 w-60 max-w-[calc(100%-1.5rem)] rounded-md border p-1 shadow-md"
          >
            {children}
          </div>
        </>
      ) : null}
    </div>
  );
}

const NAV_VIEWS: { value: NavView; label: string }[] = [
  { value: "tree", label: "Tree" },
  { value: "timeline", label: "Timeline" },
  { value: "graph", label: "Graph" },
];

/** Stands in for the Tree/Timeline/Graph switch when the pane is narrow. */
function ViewSelect({
  value,
  onChange,
}: {
  value: NavView;
  onChange: (value: NavView) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = NAV_VIEWS.find((view) => view.value === value);
  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Select trace view"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="border-border-contrast bg-background hover:bg-accent hover:text-accent-foreground focus-visible:border-foreground/40 focus-visible:ring-foreground/10 inline-flex h-7 min-w-20 items-center justify-between gap-1 rounded-md border px-2 text-xs font-bold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:outline-hidden"
      >
        {current?.label}
        <Icon icon={ChevronDown} className="text-foreground-tertiary" />
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="bg-popover text-popover-foreground absolute top-8 right-0 z-30 min-w-32 rounded-md border p-1 shadow-md"
          >
            {NAV_VIEWS.map((view) => (
              <button
                key={view.value}
                type="button"
                role="menuitemradio"
                aria-checked={view.value === value}
                onClick={() => {
                  onChange(view.value);
                  setOpen(false);
                }}
                className="hover:bg-accent flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-xs"
              >
                {view.label}
                {view.value === value ? <Icon icon={Check} size="sm" /> : null}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function MenuSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="hover:bg-accent flex items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-sm">
      {label}
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export function TraceView({
  data,
  width,
}: {
  data: TraceEmbedData;
  width: number;
}) {
  const compact = width > 0 && width < COMPACT_WIDTH;
  const [showDebug, setShowDebug] = useState(false);
  const root = useMemo(
    () => buildTraceTree(data, showDebug),
    [data, showDebug],
  );
  const [selectedId, setSelectedId] = useState(data.id);
  const [tab, setTab] = useState<"trace" | "messages">("trace");
  const [navView, setNavView] = useState<NavView>("tree");
  const [mobileTab, setMobileTab] = useState<MobileTab>("tree");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [paneCollapsed, setPaneCollapsed] = useState(false);
  const [split, setSplit] = useState(0.4);
  const [bodyRef, bodyWidth] = useElementWidth<HTMLDivElement>();
  const dragging = useRef(false);

  const hiddenCount = data.observations.filter(
    (o) => o.level === "DEBUG",
  ).length;
  const selected = findNode(root, selectedId) ?? root;
  const transcript = useMemo(() => buildTranscript(data), [data]);
  const aggregated = useMemo(
    () => (hasLanggraphData(data) ? buildAggregatedGraph(data) : null),
    [data],
  );
  const expanded = useMemo(() => buildExpandedGraph(root), [root]);
  const collapsibleIds = flattenTree(root)
    .filter((n) => n.children.length > 0)
    .map((n) => n.id);
  const allCollapsed =
    collapsibleIds.length > 0 &&
    collapsibleIds.every((id) => collapsed.has(id));

  const select = (id: string) => {
    setSelectedId(id);
    if (compact) setMobileTab("data");
  };
  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const onSelectGraphNode = (node: GraphNode) => {
    if (node.observationId) select(node.observationId);
  };

  const scoreChips = data.scores
    .filter((s) => s.observationId === null)
    .map((score) => ({
      key: `score-${score.id}`,
      tight: true,
      node: (
        <ScoreChip
          name={score.name}
          value={formatScoreValue(score)}
          comment={score.comment}
        />
      ),
    }));
  const traceMetrics = [
    {
      key: "latency",
      node: (
        <Metric title={formatSeconds(root.endMs - root.startMs)}>
          {formatSeconds(root.endMs - root.startMs)}
        </Metric>
      ),
    },
    ...(root.subtreeCost !== null
      ? [
          {
            key: "cost",
            node: (
              <Metric
                dotted
                title={`exact ${formatCostExact(root.subtreeCost)}`}
              >
                {formatCostShort(root.subtreeCost)}
              </Metric>
            ),
          },
        ]
      : []),
    ...(root.subtreeTokens !== null
      ? [
          {
            key: "tokens",
            node: (
              <Metric dotted>{formatNumber(root.subtreeTokens)} tokens</Metric>
            ),
          },
        ]
      : []),
    ...(data.userId
      ? [
          {
            key: "user",
            node: <Metric title={data.userId}>user: {data.userId}</Metric>,
          },
        ]
      : []),
    ...data.tags.map((tag) => ({
      key: `tag-${tag}`,
      node: (
        <Chip title={tag}>
          <span className="py-0.5">{tag}</span>
        </Chip>
      ),
    })),
    ...scoreChips,
  ];

  const headerActions = compact ? (
    <>
      <ActionButton icon={Download} label="Download trace" />
      <ActionButton icon={EllipsisVertical} label="More actions" />
    </>
  ) : (
    <>
      <ActionButton icon={Plus} label="Add to" showLabel />
      <ActionButton icon={SquarePen} label="Annotate" showLabel />
      <ActionButton icon={MessageSquare} label="Comment" showLabel />
      <ActionButton icon={Download} label="Download trace" />
      <ActionButton icon={ExternalLink} label="Open in new tab" />
      <ActionButton icon={ArrowUp} label="Previous trace" />
      <ActionButton icon={ArrowDown} label="Next trace" />
      <ActionButton icon={EllipsisVertical} label="More actions" />
    </>
  );

  const navContent = (view: NavView): ReactNode => {
    if (view === "timeline") {
      return (
        <TraceTimeline
          root={root}
          selectedId={selected.id}
          onSelect={select}
          compact={compact}
        />
      );
    }
    if (view === "graph") {
      return (
        <TraceGraph
          aggregated={aggregated}
          expanded={expanded}
          activeNodeId={{
            aggregated: langgraphNodeOf(selected.observation),
            expanded: selected.kind === "trace" ? null : selected.id,
          }}
          onSelectNode={onSelectGraphNode}
        />
      );
    }
    return (
      <TraceTree
        root={root}
        selectedId={selected.id}
        onSelect={select}
        collapsed={collapsed}
        onToggle={toggle}
        query={query}
      />
    );
  };

  const notice =
    !compact && !showDebug && hiddenCount > 0 ? (
      <HiddenNotice count={hiddenCount} onShowAll={() => setShowDebug(true)} />
    ) : null;

  const onSplitterDown = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onSplitterMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !bodyRef.current) return;
    const rect = bodyRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const clamped = Math.min(Math.max(x, MIN_PANE), rect.width - MIN_PANE);
    setSplit(clamped / rect.width);
  };

  const toggleAll = () =>
    setCollapsed(allCollapsed ? new Set() : new Set(collapsibleIds));
  const debugSwitch = (
    <MenuSwitch
      label="Show debug observations"
      checked={showDebug}
      onChange={setShowDebug}
    />
  );

  const navHeader = (
    <div className="text-popover-foreground flex h-auto w-full shrink-0 flex-col rounded-none border-b bg-transparent">
      <div className="@container/navheader relative">
        <div className="grid min-h-8 grid-cols-[auto_minmax(0,1fr)_auto] items-center py-1 pr-3 pl-1 @max-[299px]/navheader:min-h-0 @max-[299px]/navheader:gap-y-1 @max-[299px]/navheader:pt-1 @max-[299px]/navheader:pb-1.5">
          <div className="col-start-1 row-start-1 flex flex-row items-center p-0.5">
            <IconButton
              icon={PanelLeftClose}
              label="Collapse panel"
              onClick={() => setPaneCollapsed(true)}
            />
          </div>
          <div className="@max-[299px]/navheader:bg-background @max-[299px]/navheader:focus-within:border-foreground/40 @max-[299px]/navheader:focus-within:ring-foreground/10 relative col-start-2 row-start-1 min-w-0 @max-[299px]/navheader:col-span-3 @max-[299px]/navheader:col-start-1 @max-[299px]/navheader:row-start-2 @max-[299px]/navheader:ml-1 @max-[299px]/navheader:rounded-md @max-[299px]/navheader:border @max-[299px]/navheader:shadow-xs @max-[299px]/navheader:focus-within:ring-3">
            <div className="relative flex items-center p-1 @max-[299px]/navheader:p-0">
              <Icon
                icon={Search}
                className="absolute top-1/2 left-2 mr-2 -translate-y-1/2 opacity-50"
              />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                aria-label="Search observations"
                className="placeholder:text-muted-foreground flex h-7 w-full min-w-0 rounded-md border-0 bg-transparent py-3 pr-0 pl-6 text-xs outline-hidden placeholder:font-mono @max-[299px]/navheader:h-[1.625rem]"
              />
            </div>
          </div>
          <div className="col-start-3 row-start-1 flex shrink-0 flex-row items-center gap-0.5">
            <div className="hidden flex-row items-center gap-0.5 @min-[510px]/navheader:flex">
              <IconButton
                icon={allCollapsed ? UnfoldVertical : FoldVertical}
                label={allCollapsed ? "Expand all" : "Collapse all"}
                onClick={toggleAll}
              />
              <MenuButton icon={Settings2} label="View options">
                {debugSwitch}
              </MenuButton>
            </div>
            <div className="@min-[510px]/navheader:hidden">
              <MenuButton icon={EllipsisVertical} label="More">
                <button
                  type="button"
                  role="menuitem"
                  onClick={toggleAll}
                  className="hover:bg-accent flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm"
                >
                  <Icon icon={allCollapsed ? UnfoldVertical : FoldVertical} />
                  {allCollapsed ? "Expand all" : "Collapse all"}
                </button>
                {debugSwitch}
              </MenuButton>
            </div>
            <div className="ml-2 hidden @min-[380px]/navheader:block">
              <InsetTabs
                label="Trace view"
                value={navView}
                onChange={setNavView}
                options={NAV_VIEWS}
              />
            </div>
            <div className="ml-2 @min-[380px]/navheader:hidden">
              <ViewSelect value={navView} onChange={setNavView} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden">
      <header className="shrink-0 border-b" aria-label="Trace details">
        <div className="flex min-h-10 shrink-0 flex-row flex-nowrap items-center justify-between gap-2 overflow-hidden pt-3 pr-4 pb-1.5 pl-4">
          <div className="flex min-w-0 items-center gap-2">
            {compact ? (
              <TypeTile type="TRACE" label="Trace" />
            ) : (
              <InsetTabs
                label="Entity view"
                size="sm"
                value="trace"
                onChange={() => undefined}
                options={[
                  {
                    value: "trace",
                    label: "Trace",
                    icon: <Icon icon={ListTree} />,
                  },
                  {
                    value: "session",
                    label: "Session",
                    icon: <Icon icon={Clock} />,
                    disabled: true,
                    title:
                      "Session view requires project access and a trace belonging to a session.",
                  },
                ]}
              />
            )}
            <h2
              className="text-primary min-w-0 truncate pt-px pb-0.75 text-lg leading-6 font-bold"
              title={data.name}
            >
              {data.name}
            </h2>
          </div>
          <div className="flex shrink-0 flex-row items-center gap-1">
            {headerActions}
          </div>
        </div>
        <MetricRow items={traceMetrics} />
      </header>

      <div
        className={cn(
          "flex shrink-0 items-center border-b px-2",
          compact && "hidden",
        )}
      >
        <div className="shrink-0">
          <UnderlineTabs
            label="Trace views"
            value={tab}
            onChange={setTab}
            options={[
              { value: "trace", label: "Trace" },
              { value: "messages", label: "Messages" },
            ]}
          />
        </div>
      </div>

      {tab === "messages" ? (
        <div className="min-h-0 flex-1">
          <MessagesView
            entries={transcript}
            onOpenObservation={(id) => {
              setShowDebug(true);
              setSelectedId(id);
              setTab("trace");
              if (compact) setMobileTab("data");
            }}
          />
        </div>
      ) : compact ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center border-b px-2">
            <UnderlineTabs
              label="Trace view"
              value={mobileTab}
              onChange={setMobileTab}
              fill
              options={[
                { value: "tree", label: "Tree" },
                { value: "timeline", label: "Timeline" },
                { value: "graph", label: "Graph" },
                { value: "data", label: "Data" },
              ]}
            />
          </div>
          {mobileTab === "data" ? (
            <div className="min-h-0 flex-1">
              <ObservationDetail
                key={selected.id}
                data={data}
                node={selected}
                root={root}
                compact
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              {notice}
              <div className="min-h-0 flex-1 overflow-hidden">
                {navContent(mobileTab)}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div ref={bodyRef} className="flex min-h-0 flex-1 overflow-hidden">
          {paneCollapsed ? (
            <div className="flex w-9 shrink-0 items-start justify-end border-r py-1 pr-1">
              <IconButton
                icon={PanelLeftOpen}
                label="Expand panel"
                onClick={() => setPaneCollapsed(false)}
              />
            </div>
          ) : (
            <>
              <div
                className="flex h-full min-w-0 shrink-0 flex-col"
                style={{
                  width: bodyWidth
                    ? Math.round(bodyWidth * split)
                    : `${split * 100}%`,
                }}
              >
                {navHeader}
                {notice}
                <div className="min-h-0 flex-1 overflow-hidden">
                  {navContent(navView)}
                </div>
              </div>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize panels"
                tabIndex={0}
                onPointerDown={onSplitterDown}
                onPointerMove={onSplitterMove}
                onPointerUp={() => (dragging.current = false)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft")
                    setSplit((s) => Math.max(0.2, s - 0.02));
                  if (event.key === "ArrowRight")
                    setSplit((s) => Math.min(0.7, s + 0.02));
                }}
                className={cn(
                  "bg-border relative w-px shrink-0 cursor-col-resize touch-none transition-colors duration-200",
                  "after:bg-ring/30 after:absolute after:inset-y-0 after:-left-1 after:w-2 after:opacity-0 after:transition-opacity after:duration-200 hover:after:opacity-100 active:after:opacity-100",
                )}
              />
            </>
          )}
          <div className="min-w-0 flex-1">
            <ObservationDetail
              key={selected.id}
              data={data}
              node={selected}
              root={root}
            />
          </div>
        </div>
      )}
    </div>
  );
}
