"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import {
  Bot,
  FileSearch,
  Fan,
  Plus,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  BarRow,
  Chip,
  ScreenHeader,
  Section,
  Stats,
} from "@/components/gateway/GatewayValueProps";
import gatewayStyles from "@/components/gateway/Gateway.module.css";
import { CornerBox } from "@/components/ui/corner-box";
import { cn } from "@/lib/utils";
import {
  alertChannels,
  alertSeries,
  alertStats,
  alertThreshold,
  boundaryRows,
  boundaryStats,
  evalRuns,
  evalScores,
  evalStats,
  gatewayKeys,
  gatewayStats,
  openRows,
  openStats,
  traceBadges,
  traceObservations,
  type GovernmentPanel,
  type GovernmentValueProp,
  type PanelRow,
  type TraceObservation,
} from "./content";
import styles from "./Government.module.css";

const g = gatewayStyles;

const observationIcons: Record<TraceObservation["type"], LucideIcon> = {
  agent: Bot,
  retriever: FileSearch,
  generation: Fan,
  tool: Wrench,
  guardrail: ShieldCheck,
};

// Indent per tree level, in px.
const TREE_INDENT = 22;

// Index of the row a connector starts from: the previous sibling or the parent.
function previousLink(index: number) {
  const depth = traceObservations[index].depth;
  for (let j = index - 1; j >= 0; j--) {
    if (traceObservations[j].depth <= depth) return j;
  }
  return index;
}

/** A trace as the Langfuse trace view shows it: an observation tree. */
function TracePanel() {
  const selected = 4;
  return (
    <>
      <ScreenHeader title="benefits-agent" prefix="Trace /">
        <Chip>production</Chip>
      </ScreenHeader>
      <div className={cn(g.appBody, styles.panelBody)}>
        <div className={styles.traceBadges}>
          {traceBadges.map((badge) => (
            <span key={badge} className={styles.traceBadge}>
              {badge}
            </span>
          ))}
        </div>
        <div className={cn(styles.traceTree, g.appFade)}>
          {traceObservations.map((obs, i) => {
            const Icon = observationIcons[obs.type];
            return (
              <div
                key={obs.name}
                className={cn(
                  styles.traceRow,
                  i === selected && styles.traceRowActive,
                )}
                style={{ paddingLeft: 12 + obs.depth * TREE_INDENT }}
              >
                {/* Connector from the parent's icon, or the previous
                    sibling's line, down into this row's icon. */}
                {obs.depth > 0 && (
                  <span
                    aria-hidden
                    className={styles.traceConnector}
                    style={
                      {
                        left: 21 + (obs.depth - 1) * TREE_INDENT,
                        "--span": i - previousLink(i),
                      } as React.CSSProperties
                    }
                  />
                )}
                <span
                  className={cn(styles.traceIcon, styles[`trace-${obs.type}`])}
                >
                  <Icon aria-hidden />
                </span>
                <span className={styles.traceText}>
                  <span className={styles.traceName}>{obs.name}</span>
                  <span className={styles.traceMeta}>
                    <span>{obs.latency}</span>
                    {obs.usage && <span>{obs.usage}</span>}
                    {obs.cost && <span>{obs.cost}</span>}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function EvalsPanel() {
  return (
    <>
      <ScreenHeader title="Experiments" prefix="Dataset: eligibility-qa /">
        <span className={g.appButton}>
          <Plus aria-hidden />
          New run
        </span>
      </ScreenHeader>
      <div className={cn(g.appBody, styles.panelBody)}>
        <Stats stats={evalStats} />
        <Section title="Correctness by prompt version" note="Same dataset">
          <div className={g.appBars}>
            {evalRuns.map((run) => (
              <BarRow
                key={run.name}
                name={run.name}
                value={run.value}
                label={run.label}
                strong={run.strong}
              />
            ))}
          </div>
        </Section>
        <Section title="Scores" note="Last 7 days">
          <div className={cn(g.appBars, g.appBarsWide, g.appFade)}>
            {evalScores.map((score) => (
              <BarRow
                key={score.name}
                name={score.name}
                value={score.value}
                label={score.label}
              />
            ))}
          </div>
        </Section>
      </div>
    </>
  );
}

/** Two-column list of settings, as in an app's detail view. */
function PairTable({
  head,
  rows,
}: {
  head: [string, string];
  rows: PanelRow[];
}) {
  return (
    <div className={cn(g.appTable, styles.pairTable, g.appFade)}>
      <div className={cn(g.appRow, g.appRowHead)}>
        <span>{head[0]}</span>
        <span>{head[1]}</span>
      </div>
      {rows.map((row) => (
        <div key={row.label} className={g.appRow}>
          <span>{row.label}</span>
          <span>
            <Chip revoked={row.flag}>{row.value}</Chip>
          </span>
        </div>
      ))}
    </div>
  );
}

// Plot size in SVG units; the chart scales to the panel width.
const CHART_W = 400;
const CHART_H = 56;
const CHART_MIN = 3;
const CHART_MAX = 10;

/** Hourly metric line with the alert threshold dashed across it. */
function AlertChart() {
  const step = CHART_W / (alertSeries.length - 1);
  const y = (v: number) =>
    CHART_H - ((v - CHART_MIN) / (CHART_MAX - CHART_MIN)) * CHART_H;
  const points = alertSeries.map((v, i) => `${i * step},${y(v)}`).join(" ");
  const last = alertSeries.length - 1;
  return (
    <svg
      viewBox={`-4 -4 ${CHART_W + 8} ${CHART_H + 8}`}
      className={styles.alertChart}
      role="img"
      aria-label="p95 latency rising above the 8 second threshold"
    >
      <line
        x1={0}
        x2={CHART_W}
        y1={y(alertThreshold)}
        y2={y(alertThreshold)}
        className={styles.alertThreshold}
      />
      <polyline points={points} className={styles.alertLine} />
      <circle
        cx={last * step}
        cy={y(alertSeries[last])}
        r={4}
        className={styles.alertDot}
      />
    </svg>
  );
}

/** One alert in its firing state, as on the Alerts page. */
function AlertPanel() {
  return (
    <>
      <ScreenHeader title="Eligibility tool latency" prefix="Alerts /">
        <Chip revoked>ALERT</Chip>
      </ScreenHeader>
      <div className={cn(g.appBody, styles.panelBody)}>
        <Stats stats={alertStats} />
        <Section title="p95 latency" note="Last 14 hours">
          <AlertChart />
        </Section>
        <Section title="Notified" note="Automations">
          <PairTable head={["Channel", "Status"]} rows={alertChannels} />
        </Section>
      </div>
    </>
  );
}

/** Gateway keys, each with its own monthly budget. */
function GatewayPanel() {
  return (
    <>
      <ScreenHeader title="Gateway keys" prefix="AI Gateway /">
        <Chip>self-hosted</Chip>
      </ScreenHeader>
      <div className={cn(g.appBody, styles.panelBody)}>
        <Stats stats={gatewayStats} />
        <Section title="Keys" note="Per-key budget">
          <PairTable head={["Key", "Budget"]} rows={gatewayKeys} />
        </Section>
      </div>
    </>
  );
}

function BoundaryPanel() {
  return (
    <>
      <ScreenHeader title="Deployment" prefix="Your network /">
        <Chip>air-gapped</Chip>
      </ScreenHeader>
      <div className={cn(g.appBody, styles.panelBody)}>
        <Stats stats={boundaryStats} />
        <Section title="Components" note="Nothing runs outside">
          <PairTable head={["Component", "Runs in"]} rows={boundaryRows} />
        </Section>
      </div>
    </>
  );
}

function OpenPanel() {
  return (
    <>
      <ScreenHeader title="langfuse" prefix="Source /">
        <Chip>MIT</Chip>
      </ScreenHeader>
      <div className={cn(g.appBody, styles.panelBody)}>
        <Stats stats={openStats} />
        <Section title="Open standards" note="No lock-in">
          <PairTable head={["Area", "Built on"]} rows={openRows} />
        </Section>
      </div>
    </>
  );
}

const panels: Record<GovernmentPanel, () => React.ReactElement> = {
  trace: TracePanel,
  evals: EvalsPanel,
  alert: AlertPanel,
  gateway: GatewayPanel,
  boundary: BoundaryPanel,
  open: OpenPanel,
};

/** Vertical tabs beside an app-screen panel, like the /gateway value props. */
export function GovernmentValueProps({
  id,
  items,
}: {
  /** Prefix for the tab and panel ids, unique per section on the page. */
  id: string;
  items: GovernmentValueProp[];
}) {
  const [active, setActive] = useState(0);
  // Clicking the open prop folds it, so only the titles show.
  const [open, setOpen] = useState(true);

  const select = useCallback(
    (index: number) => {
      if (index === active && open) {
        setOpen(false);
        return;
      }
      setActive(index);
      setOpen(true);
    },
    [active, open],
  );

  return (
    <div className="grid items-start gap-10 @3xl:grid-cols-5">
      <div
        className="flex flex-col border-t border-line-structure @3xl:col-span-2"
        role="tablist"
        aria-orientation="vertical"
      >
        {items.map((prop, i) => {
          const isActive = i === active;
          const isOpen = isActive && open;
          return (
            <div key={prop.title} className="border-b border-line-structure">
              <button
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={isActive}
                aria-expanded={isOpen}
                aria-controls={`${id}-panel`}
                onClick={() => select(i)}
                className={cn(
                  "block w-full cursor-pointer py-5 pr-4 text-left font-analog text-[22px] leading-[1.2] transition-colors",
                  isOpen
                    ? "pb-2 text-text-primary"
                    : "text-text-tertiary hover:text-text-secondary",
                )}
              >
                {prop.title}
              </button>
              {isOpen && (
                // Every prop's details share one grid cell, so the open row is as
                // tall as the longest one and the page doesn't jump on a switch.
                <div className="grid max-w-[440px] pb-5">
                  {items.map((detail, j) => (
                    <div
                      key={detail.title}
                      aria-hidden={j !== i || undefined}
                      className={cn(
                        "col-start-1 row-start-1 flex flex-col",
                        j !== i && "invisible",
                      )}
                    >
                      <p className="text-[15px] leading-[1.5] text-text-secondary">
                        {detail.body.map((part) =>
                          typeof part === "string" ? (
                            part
                          ) : (
                            <Link
                              key={part.href}
                              href={part.href}
                              className="text-text-primary underline decoration-line-structure underline-offset-4 hover:decoration-text-primary"
                            >
                              {part.text}
                            </Link>
                          ),
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <CornerBox
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${active}`}
        className="@container/panel min-w-0 rounded-[2px] @3xl:col-span-3 shadow-[-8px_18px_12px_rgba(0,0,0,0.02),-4px_8px_9px_rgba(0,0,0,0.03),-1px_2px_5px_rgba(0,0,0,0.04)]"
      >
        <div className={g.screen}>
          {/* Panels share one grid cell, so the window keeps its size. */}
          <div className={g.appWindow}>
            {items.map((prop, i) => {
              const Panel = panels[prop.panel];
              return (
                <div
                  key={prop.panel}
                  className={cn(
                    "min-w-0 [grid-area:1/1]",
                    i === active ? "visible" : "invisible",
                  )}
                  aria-hidden={i !== active}
                >
                  <Panel />
                </div>
              );
            })}
          </div>
        </div>
      </CornerBox>
    </div>
  );
}
