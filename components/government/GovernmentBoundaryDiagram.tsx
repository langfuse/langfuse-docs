import Image from "next/image";
import type { ReactNode } from "react";
import { MonoLabel } from "@/components/home/academy-loop/shared";
import { CornerBox } from "@/components/ui";
import { cn } from "@/lib/utils";
import gatewayStyles from "@/components/gateway/Gateway.module.css";
import { boundary } from "./content";
import styles from "./Government.module.css";

// Deployment inside the agency's network on /government, built from the
// /gateway flow diagram pieces. Keep the labels in sync with the figure text
// in md-override/government.md.

const DETAIL =
  "text-left text-[13px] leading-snug tracking-[-0.2px] text-text-tertiary";

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item}
          className="block border border-line-structure px-2 py-1 text-[13px] leading-none text-text-secondary"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function Panel({
  caption,
  children,
  className,
}: {
  caption: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <CornerBox
      className={cn(
        "flex flex-col gap-2 bg-[var(--flow-panel)] p-4",
        className,
      )}
    >
      <MonoLabel className="lowercase">{caption}</MonoLabel>
      {children}
    </CornerBox>
  );
}

function LangfuseLabel() {
  return (
    <div className="flex items-center pb-3">
      {/* The wordmark file is 2255 x 527. */}
      <Image
        src="/langfuse_logo.svg"
        alt="Langfuse"
        width={90}
        height={21}
        className="h-[21px] w-auto dark:hidden"
      />
      <Image
        src="/langfuse_logo_white.svg"
        alt="Langfuse"
        width={90}
        height={21}
        className="hidden h-[21px] w-auto dark:block"
      />
    </div>
  );
}

function FlowLine({ vertical }: { vertical?: boolean }) {
  return (
    <svg
      aria-hidden
      className={cn(
        "block overflow-visible",
        vertical ? "h-full w-[2px]" : "h-[2px] w-full",
      )}
    >
      <line
        x1={vertical ? 1 : 0}
        y1={vertical ? 0 : 1}
        x2={vertical ? 1 : "100%"}
        y2={vertical ? "100%" : 1}
        className={gatewayStyles.flowLine}
      />
    </svg>
  );
}

function Arrow({ vertical }: { vertical?: boolean }) {
  return vertical ? (
    <div className="flex h-6 justify-center" aria-hidden="true">
      <FlowLine vertical />
    </div>
  ) : (
    <div className="flex items-center" aria-hidden="true">
      <FlowLine />
    </div>
  );
}

function LangfusePanel() {
  return (
    <CornerBox className="flex flex-col bg-[var(--flow-panel)] p-4">
      <LangfuseLabel />
      {boundary.langfuse.map((card, i) => (
        <div key={card.title} className="flex flex-col">
          {i > 0 && <Arrow vertical />}
          <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-3 sm:p-4">
            <span className="text-[15px] font-medium leading-tight text-text-primary">
              {card.title}
            </span>
            <ul className="flex flex-col gap-1">
              {card.details.map((detail) => (
                <li key={detail} className={cn("flex gap-1.5", DETAIL)}>
                  <span aria-hidden className="text-text-disabled">
                    –
                  </span>
                  {detail}
                </li>
              ))}
            </ul>
          </CornerBox>
        </div>
      ))}
    </CornerBox>
  );
}

function ClientsPanel() {
  return (
    <Panel caption={boundary.clients.caption}>
      <Chips items={boundary.clients.items} />
    </Panel>
  );
}

function StoresColumn() {
  return (
    <div className="flex flex-col">
      <Panel caption={boundary.stores.caption}>
        <Chips items={boundary.stores.items} />
      </Panel>
      <Arrow vertical />
      <Panel caption={boundary.models.caption}>
        <p className={DETAIL}>{boundary.models.detail}</p>
      </Panel>
    </div>
  );
}

/** The dashed edge of the network, with nothing crossing it. */
function Boundary({ children }: { children: ReactNode }) {
  return (
    <div className={cn("relative p-4 pt-10 sm:p-5 sm:pt-11", styles.boundary)}>
      <MonoLabel className="absolute left-4 top-4 lowercase sm:left-5">
        {boundary.network}
      </MonoLabel>
      {children}
    </div>
  );
}

function Outside() {
  return (
    <div className="flex flex-col items-center" aria-hidden="true">
      <div className="h-8 w-px border-l border-dashed border-line-cta" />
      <span className="flex size-5 items-center justify-center border border-line-structure bg-surface-bg font-mono text-[12px] leading-none text-text-tertiary">
        ×
      </span>
      <MonoLabel className="mt-2 text-center lowercase">
        {boundary.outside}
      </MonoLabel>
    </div>
  );
}

function WideFlow() {
  return (
    <div className="hidden @[640px]/flow:block" aria-hidden="true">
      <Boundary>
        <div className="grid grid-cols-[minmax(150px,0.7fr)_36px_minmax(0,1fr)_36px_minmax(150px,0.7fr)] items-center">
          <ClientsPanel />
          <Arrow />
          <LangfusePanel />
          <Arrow />
          <StoresColumn />
        </div>
      </Boundary>
      <Outside />
    </div>
  );
}

function CompactFlow() {
  return (
    <div
      className="mx-auto flex max-w-[420px] flex-col @[640px]/flow:hidden"
      aria-hidden="true"
    >
      <Boundary>
        <div className="flex flex-col">
          <ClientsPanel />
          <Arrow vertical />
          <LangfusePanel />
          <Arrow vertical />
          <StoresColumn />
        </div>
      </Boundary>
      <Outside />
    </div>
  );
}

export function GovernmentBoundaryDiagram() {
  return (
    <CornerBox className={cn(gatewayStyles.flowFrame, "px-5 py-10")}>
      <figure className="not-prose @container/flow m-0 text-left">
        <WideFlow />
        <CompactFlow />
        <figcaption className="sr-only">
          Everything runs inside your network. Your apps and agents send traces
          and model calls to Langfuse Web and Worker, which handle tracing,
          evaluations, prompts and audit logs, and to the AI Gateway (beta),
          which applies gateway keys, budgets and guardrails. Langfuse stores
          data in your Postgres, ClickHouse, Redis and S3-compatible storage,
          and calls your own model endpoints for evaluations and the gateway.
          Nothing crosses the boundary: no telemetry, no vendor access, no
          connection back.
        </figcaption>
      </figure>
    </CornerBox>
  );
}
