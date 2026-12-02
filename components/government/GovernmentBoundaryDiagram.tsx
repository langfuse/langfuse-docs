import Image from "next/image";
import type { ReactNode } from "react";
import { MonoLabel } from "@/components/home/academy-loop/shared";
import { CornerBox } from "@/components/ui";
import { cn } from "@/lib/utils";
import gatewayStyles from "@/components/gateway/Gateway.module.css";

// Deployment diagram on /government, built from the /gateway flow diagram pieces.
// Keep the labels in sync with the figure text in md-override/government.md.

const clients = ["Mission agents", "Chat assistants", "Internal apps"];
const langfuseFeatures = [
  "Tracing and sessions",
  "Evaluations and experiments",
  "Prompt management",
  "AI Gateway",
];
const models = ["Self-hosted open models", "Authorized model endpoints"];

const DETAIL =
  "text-left text-[13px] leading-snug tracking-[-0.2px] text-text-tertiary";

function Title({ children }: { children: ReactNode }) {
  return (
    <span className="text-[15px] font-medium leading-tight text-text-primary">
      {children}
    </span>
  );
}

function ChipList({ items }: { items: string[] }) {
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

function ClientsPanel() {
  return (
    <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-4">
      <MonoLabel className="lowercase">Your AI systems</MonoLabel>
      <ChipList items={clients} />
      <p className={DETAIL}>Send traces over OpenTelemetry or the SDKs</p>
    </CornerBox>
  );
}

function ModelsPanel() {
  return (
    <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-4">
      <MonoLabel className="lowercase">Models in your enclave</MonoLabel>
      <ChipList items={models} />
      <p className={DETAIL}>Power LLM-as-a-judge, playground and gateway</p>
    </CornerBox>
  );
}

function LangfuseLabel() {
  return (
    <div className="flex flex-wrap items-end gap-1.5 pb-3">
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
      <span className="whitespace-nowrap font-analog text-[18px] leading-none text-text-primary">
        for Government
      </span>
    </div>
  );
}

function PlatformCard() {
  return (
    <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-3 sm:p-4">
      <Title>Langfuse Platform</Title>
      <ul className="flex flex-col gap-1">
        {langfuseFeatures.map((feature) => (
          <li key={feature} className={cn("flex gap-1.5", DETAIL)}>
            <span aria-hidden className="text-text-disabled">
              –
            </span>
            {feature}
          </li>
        ))}
      </ul>
      <MonoLabel className="pt-1">FIPS mode, hardened images</MonoLabel>
    </CornerBox>
  );
}

function ClickHouseCard() {
  return (
    <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-3 sm:p-4">
      <Title>ClickHouse Government</Title>
      <p className={DETAIL}>
        Stores traces, observations and scores on hardened, self-managed
        infrastructure
      </p>
    </CornerBox>
  );
}

/** Dotted connector; its dots travel the way the data flows. */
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

function VerticalArrow({ className }: { className?: string }) {
  return (
    <div className={cn("flex justify-center", className)} aria-hidden="true">
      <FlowLine vertical />
    </div>
  );
}

function PanelArrow() {
  return (
    <div className="flex items-center" aria-hidden="true">
      <FlowLine />
    </div>
  );
}

function LangfusePanel() {
  return (
    <CornerBox className="flex flex-col bg-[var(--flow-panel)] p-4">
      <LangfuseLabel />
      <PlatformCard />
      <VerticalArrow className="h-6" />
      <ClickHouseCard />
    </CornerBox>
  );
}

/** Dashed outline around everything that runs on agency infrastructure. */
function Boundary({ children }: { children: ReactNode }) {
  return (
    <div className="relative border border-dashed border-line-cta px-3 pb-4 pt-8 sm:px-5 sm:pb-5">
      <MonoLabel className="absolute left-3 top-3 lowercase sm:left-5">
        Your boundary: on-premises, private cloud or air-gapped
      </MonoLabel>
      {children}
    </div>
  );
}

/** What stays outside: nothing crosses the boundary to Langfuse. */
function Outside() {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <MonoLabel className="lowercase">Outside your boundary</MonoLabel>
      <span className="border border-line-structure bg-[var(--flow-panel)] px-2 py-1 text-[13px] leading-none text-text-secondary line-through decoration-text-tertiary">
        Telemetry to Langfuse
      </span>
      <span className="border border-line-structure bg-[var(--flow-panel)] px-2 py-1 text-[13px] leading-none text-text-secondary line-through decoration-text-tertiary">
        Vendor access
      </span>
    </div>
  );
}

// The three panels and both arrows center on one line.
function WideFlow() {
  return (
    <div
      aria-hidden="true"
      className="hidden grid-cols-[minmax(160px,0.7fr)_40px_minmax(0,1fr)_40px_minmax(160px,0.7fr)] items-center @3xl/flow:grid"
    >
      <ClientsPanel />
      <PanelArrow />
      <LangfusePanel />
      <PanelArrow />
      <ModelsPanel />
    </div>
  );
}

function CompactFlow() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex max-w-[420px] flex-col @3xl/flow:hidden"
    >
      <ClientsPanel />
      <VerticalArrow className="h-8" />
      <LangfusePanel />
      <VerticalArrow className="h-8" />
      <ModelsPanel />
    </div>
  );
}

export function GovernmentBoundaryDiagram() {
  return (
    <CornerBox className={cn(gatewayStyles.flowFrame, "px-5 py-10")}>
      <figure className="not-prose @container/flow m-0 text-left">
        <Boundary>
          <WideFlow />
          <CompactFlow />
        </Boundary>
        <Outside />
        <figcaption className="sr-only">
          Everything runs inside your boundary: on-premises, in a private cloud
          or air-gapped. Your mission agents, chat assistants and internal apps
          send traces to Langfuse for Government over OpenTelemetry or the SDKs.
          The Langfuse Platform runs tracing, evaluations, prompt management and
          the AI Gateway in FIPS mode on hardened images, and stores traces,
          observations and scores in ClickHouse Government. Evaluations, the
          playground and the gateway call models inside your enclave. Nothing
          goes to Langfuse: no telemetry and no vendor access.
        </figcaption>
      </figure>
    </CornerBox>
  );
}
