"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Plus } from "lucide-react";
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
  boundaryRows,
  boundaryStats,
  evalRuns,
  evalScores,
  evalStats,
  gatewayStats,
  guardrailRows,
  hardeningRows,
  hardeningStats,
  openRows,
  openStats,
  traceSpans,
  traceStats,
  traceUser,
  type GovernmentPanel,
  type GovernmentValueProp,
  type PanelRow,
} from "./content";
import styles from "./Government.module.css";

const g = gatewayStyles;

function TracePanel() {
  return (
    <>
      <ScreenHeader title="benefits-agent" prefix="Trace">
        <Chip>production</Chip>
      </ScreenHeader>
      <div className={g.appBody}>
        <Stats stats={traceStats} />
        <Section title="Agent steps" note={traceUser}>
          <div className={cn(styles.traceTree, g.appFade)}>
            {traceSpans.map((span, i) => (
              <div
                key={span.name}
                className={cn(
                  styles.traceRow,
                  i === 4 && styles.traceRowActive,
                )}
                style={{ paddingLeft: 16 + span.depth * 20 }}
              >
                <span className={styles.traceKind}>{span.kind}</span>
                <span className={styles.traceName}>{span.name}</span>
                <span className={styles.traceTime}>{span.ms}</span>
              </div>
            ))}
          </div>
        </Section>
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
      <div className={g.appBody}>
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

function GatewayPanel() {
  return (
    <>
      <ScreenHeader title="Guardrails" prefix="AI Gateway /">
        <Chip>beta</Chip>
      </ScreenHeader>
      <div className={g.appBody}>
        <Stats stats={gatewayStats} />
        <Section title="Rules" note="Requests and responses">
          <div className={cn(g.appTable, g.appFade)}>
            <div className={cn(g.appRow, g.appRowHead)}>
              <span>Rule</span>
              <span>Scope</span>
              <span>Action</span>
            </div>
            {guardrailRows.map((row) => (
              <div key={row.rule} className={g.appRow}>
                <span>{row.rule}</span>
                <span>
                  <Chip>organization</Chip>
                </span>
                <span>
                  <Chip revoked={row.action === "Block"}>{row.action}</Chip>
                </span>
              </div>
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

function BoundaryPanel() {
  return (
    <>
      <ScreenHeader title="Deployment" prefix="Your network /">
        <Chip>air-gapped</Chip>
      </ScreenHeader>
      <div className={g.appBody}>
        <Stats stats={boundaryStats} />
        <Section title="Components" note="Nothing runs outside">
          <PairTable head={["Component", "Runs in"]} rows={boundaryRows} />
        </Section>
      </div>
    </>
  );
}

function HardeningPanel() {
  return (
    <>
      <ScreenHeader title="Startup checks" prefix="langfuse-web /">
        <Chip>FIPS mode</Chip>
      </ScreenHeader>
      <div className={g.appBody}>
        <Stats stats={hardeningStats} />
        <Section title="Checks" note="Fails closed">
          <PairTable head={["Check", "Result"]} rows={hardeningRows} />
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
      <div className={g.appBody}>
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
  gateway: GatewayPanel,
  boundary: BoundaryPanel,
  hardening: HardeningPanel,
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
                {prop.beta && (
                  <span className="ml-2 inline-block border border-line-structure bg-surface-1 px-1.5 py-1 align-middle font-mono text-[11px] leading-none text-text-secondary">
                    Beta
                  </span>
                )}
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
