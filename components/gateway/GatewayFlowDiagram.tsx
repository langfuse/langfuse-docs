import { SiGithub, SiLinear, SiSentry } from "@icons-pack/react-simple-icons";
import Image from "next/image";
import type { ReactNode } from "react";
import { MonoLabel } from "@/components/home/academy-loop/shared";
import { CornerBox } from "@/components/ui";
import { cn } from "@/lib/utils";
import { heroMoreProviders, heroProviders, type ProviderIcon } from "./content";
import styles from "./Gateway.module.css";

// Request flow on /gateway and /docs/gateway/overview, built from the homepage
// diagram pieces. Keep the labels in sync with the figure text in
// md-override/gateway.md and renderGatewayFlowDiagram in
// lib/markdown-component-renderers.js.

const CLIENTS_CAPTION = "Coding agents and apps";
const PROVIDERS_CAPTION = "Model providers";
const clients = ["Claude Code", "Codex", "OpenCode", "Your apps"];
const providers = heroProviders.slice(0, 4);
const moreProviders: ProviderIcon[] = [
  heroProviders[4],
  ...heroMoreProviders.slice(0, 2),
];
const MCP_CAPTION = "MCP servers";
// GitHub and Sentry follow the text color, because their brand colors are too dark for dark mode.
const mcpServers = [
  { name: "GitHub", Icon: SiGithub },
  { name: "Linear", Icon: SiLinear, brandColor: true },
  { name: "Sentry", Icon: SiSentry },
];
const gatewaySteps = [
  "Authorizes the gateway key",
  "Maps the model to a provider",
  "Routes tool calls to MCP servers",
];

function Title({ children }: { children: ReactNode }) {
  return (
    <span className="text-[15px] font-medium leading-tight text-text-primary">
      {children}
    </span>
  );
}

const DETAIL =
  "text-left text-[13px] leading-snug tracking-[-0.2px] text-text-tertiary";

function IconTile({
  provider,
  decorative,
}: {
  provider: ProviderIcon;
  decorative?: boolean;
}) {
  return (
    <span
      title={decorative ? undefined : provider.name}
      className="flex h-6 w-6 shrink-0 items-center justify-center border border-line-structure bg-surface-1"
    >
      <Image
        src={provider.icon}
        alt={decorative ? "" : provider.name}
        width={14}
        height={14}
        className={cn(
          "h-3.5 w-3.5 object-contain",
          provider.monochrome && "dark:brightness-0 dark:invert",
        )}
      />
    </span>
  );
}

function ClientsPanel() {
  return (
    <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-4">
      <MonoLabel className="lowercase">{CLIENTS_CAPTION}</MonoLabel>
      <ul className="flex flex-wrap gap-1.5">
        {clients.map((client) => (
          <li
            key={client}
            className="block border border-line-structure px-2 py-1 text-[13px] leading-none text-text-secondary"
          >
            {client}
          </li>
        ))}
      </ul>
    </CornerBox>
  );
}

function ProvidersPanel() {
  return (
    <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-4">
      <MonoLabel className="lowercase">{PROVIDERS_CAPTION}</MonoLabel>
      {/* One provider per row in the wide layout, two columns when stacked. */}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 @[600px]/flow:grid-cols-1">
        {providers.map((provider) => (
          <li key={provider.name} className="flex items-center gap-2">
            <IconTile provider={provider} decorative />
            <span className="text-[13px] leading-none text-text-secondary">
              {provider.name}
            </span>
          </li>
        ))}
        <li className="col-span-2 flex items-center gap-1.5 @[600px]/flow:col-span-1">
          {moreProviders.map((provider) => (
            <IconTile key={provider.name} provider={provider} />
          ))}
          <MonoLabel className="ml-0.5 whitespace-nowrap">and more</MonoLabel>
        </li>
      </ul>
    </CornerBox>
  );
}

function McpServersPanel() {
  return (
    <CornerBox className="flex flex-col gap-2 bg-[var(--flow-panel)] p-4">
      {/* Not lowercased like the other captions: MCP is an acronym. */}
      <MonoLabel>{MCP_CAPTION}</MonoLabel>
      {/* Same rows as the provider list: one per row when wide, two columns when stacked. */}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 @[600px]/flow:grid-cols-1">
        {mcpServers.map(({ name, Icon, brandColor }) => (
          <li key={name} className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center border border-line-structure bg-surface-1 text-text-primary">
              <Icon
                aria-hidden
                title=""
                size={14}
                color={brandColor ? "default" : "currentColor"}
              />
            </span>
            <span className="text-[13px] leading-none text-text-secondary">
              {name}
            </span>
          </li>
        ))}
        <li className="flex h-6 items-center">
          <MonoLabel className="whitespace-nowrap">and more</MonoLabel>
        </li>
      </ul>
    </CornerBox>
  );
}

/** Langfuse wordmark naming the panel that holds everything running inside Langfuse. */
function LangfuseLabel({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center", className)}>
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

function GatewayCard({ className }: { className?: string }) {
  return (
    <CornerBox
      className={cn(
        "flex flex-col gap-2 bg-[var(--flow-panel)] p-3 sm:p-4",
        className,
      )}
    >
      <Title>AI Gateway</Title>
      <ul className="flex flex-col gap-1">
        {gatewaySteps.map((step) => (
          <li key={step} className={cn("flex gap-1.5", DETAIL)}>
            <span aria-hidden className="text-text-disabled">
              –
            </span>
            {step}
          </li>
        ))}
      </ul>
    </CornerBox>
  );
}

function TracingCard({ className }: { className?: string }) {
  return (
    <CornerBox
      className={cn(
        "flex flex-col gap-2 bg-[var(--flow-panel)] p-3 sm:p-4",
        className,
      )}
    >
      <Title>Langfuse Platform</Title>
      <p className={DETAIL}>
        Apply Evals, Topics, Alerts and more on your traces
      </p>
    </CornerBox>
  );
}

/** Dotted connector; its dots travel the way the request flows. */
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
        className={styles.flowLine}
      />
    </svg>
  );
}

/** Gateway to tracing: a 24px gutter between the two cards. */
function CardArrow() {
  return (
    <div className="flex h-6 justify-center" aria-hidden="true">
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
      <LangfuseLabel className="pb-3" />
      <GatewayCard />
      <CardArrow />
      <TracingCard />
    </CornerBox>
  );
}

// Clients and the Langfuse panel center on one line. Model providers and MCP
// servers stack on the right, each with its own connector from the Langfuse panel.
function WideFlow() {
  return (
    <div
      aria-hidden="true"
      className="hidden grid-cols-[minmax(172px,0.7fr)_44px_minmax(0,1fr)_44px_minmax(172px,0.7fr)] items-center @[600px]/flow:grid"
    >
      <ClientsPanel />
      <PanelArrow />
      <LangfusePanel />
      <div className="col-span-2 grid grid-cols-subgrid gap-y-3">
        <PanelArrow />
        <ProvidersPanel />
        <PanelArrow />
        <McpServersPanel />
      </div>
    </div>
  );
}

function DownArrow() {
  return (
    <div className="flex h-8 justify-center" aria-hidden="true">
      <FlowLine vertical />
    </div>
  );
}

function CompactFlow() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex max-w-[420px] flex-col @[600px]/flow:hidden"
    >
      <ClientsPanel />
      <DownArrow />
      <LangfusePanel />
      <DownArrow />
      <div className="flex flex-col gap-2">
        <ProvidersPanel />
        <McpServersPanel />
      </div>
    </div>
  );
}

export function GatewayFlowDiagram() {
  return (
    <CornerBox className={cn(styles.flowFrame, "px-5 py-10")}>
      <figure className="not-prose @container/flow m-0 text-left">
        <WideFlow />
        <CompactFlow />
        <figcaption className="sr-only">
          Coding agents such as Claude Code, Codex and OpenCode, and your own
          apps, send requests to the AI Gateway inside Langfuse. The gateway
          authorizes the gateway key, maps the model to a provider and routes
          tool calls to MCP servers. It calls the model provider, such as
          Anthropic, OpenAI, Google AI or Bedrock, or the MCP server, such as
          GitHub, Linear or Sentry. On the Langfuse Platform, you apply Evals,
          Topics, Alerts and more on your traces.
        </figcaption>
      </figure>
    </CornerBox>
  );
}
