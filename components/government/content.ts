// Copy and mock data for the Langfuse for Government landing page (/government).
// Markdown for agents and .md consumers lives in md-override/government.md.
// Keep user-facing copy in both files in sync.
//
// Claims rules for this page: say "FIPS validated cryptographic modules" and
// "Iron Bank-hardened UBI 9 images". Never say Langfuse is FIPS validated or
// certified, never claim FedRAMP, NIST 800-53, STIG, CIS or impact levels, and
// always label the AI Gateway as beta.

import type { ValuePropText } from "@/components/gateway/content";

export const START_FREE_HREF = "/self-hosting";
export const DOCS_HREF =
  "/self-hosting/configuration/hardening#hardening-for-government";

export const customerNames = [
  "GovTech",
  "Allocore",
  "Arizona State University",
  "Town of Cary",
  "State of California Office of Data and Innovation",
] as const;

// Boundary diagram. Keep the labels in sync with the figure in
// md-override/government.md.
export const boundary = {
  network: "Your network",
  clients: {
    caption: "Your apps and agents",
    items: ["Agents", "LLM apps", "Coding agents", "OpenTelemetry"],
  },
  langfuse: [
    {
      title: "Langfuse Web and Worker",
      details: ["Tracing and evaluations", "Prompts and audit logs"],
    },
    {
      title: "AI Gateway (beta)",
      details: ["Gateway keys and budgets", "Guardrails on PII and secrets"],
    },
  ],
  stores: {
    caption: "Your data stores",
    items: ["Postgres", "ClickHouse", "Redis", "S3-compatible storage"],
  },
  models: {
    caption: "Your model endpoints",
    detail: "For evaluations and the gateway",
  },
  outside: "No telemetry, no vendor access, no connection back",
};

export type GovernmentPanel =
  | "trace"
  | "evals"
  | "gateway"
  | "boundary"
  | "hardening"
  | "open";

export type GovernmentValueProp = {
  title: string;
  beta?: boolean;
  body: ValuePropText[];
  panel: GovernmentPanel;
};

// "Some agents cannot fail."
export const qualityProps: GovernmentValueProp[] = [
  {
    title: "Account for every AI decision",
    panel: "trace",
    body: [
      "Every model call and agent step is a ",
      { text: "trace", href: "/docs/observability/overview" },
      ": who asked, what happened and why.",
    ],
  },
  {
    title: "Prove quality before and after release",
    panel: "evals",
    body: [
      "Run ",
      { text: "evaluations", href: "/docs/evaluation/overview" },
      " on datasets before release, and score live traffic after it.",
    ],
  },
  {
    title: "Control AI at the entry point with AI Gateway",
    beta: true,
    panel: "gateway",
    body: [
      "Route every model call through the ",
      { text: "AI Gateway", href: "/gateway" },
      ", with approved models, budgets and ",
      { text: "guardrails", href: "/docs/gateway/features/guardrails" },
      ".",
    ],
  },
];

// "Your data can't leave your environment."
export const boundaryProps: GovernmentValueProp[] = [
  {
    title: "Runs inside your boundary",
    panel: "boundary",
    body: [
      "Every component runs in your network, ",
      {
        text: "fully air-gapped",
        href: "/resources/engineering/air-gapped-llm-observability",
      },
      ". No telemetry, no connection back.",
    ],
  },
  {
    title: "Hardening your assessor can check",
    panel: "hardening",
    body: [
      { text: "FIPS mode", href: "/self-hosting/configuration/fips-mode" },
      " on validated modules, and ",
      {
        text: "hardened images",
        href: "/self-hosting/configuration/hardening#hardened-images",
      },
      " on Iron Bank UBI 9.",
    ],
  },
  {
    title: "Open and inspectable",
    panel: "open",
    body: [
      "An ",
      { text: "MIT-licensed core", href: "/handbook/chapters/open-source" },
      " your assessor can read, built on OpenTelemetry.",
    ],
  },
];

// Mock data for the product panels. Names, models and numbers are invented.
export const traceSpans = [
  { name: "benefits-agent", depth: 0, kind: "agent", ms: "4.82s" },
  { name: "retrieve-policy", depth: 1, kind: "retriever", ms: "0.61s" },
  { name: "llm-plan", depth: 1, kind: "generation", ms: "1.34s" },
  { name: "check-eligibility", depth: 1, kind: "tool", ms: "0.88s" },
  { name: "llm-answer", depth: 1, kind: "generation", ms: "1.71s" },
  { name: "pii-check", depth: 2, kind: "guardrail", ms: "0.04s" },
] as const;

export const traceStats = [
  { label: "Steps", value: "6" },
  { label: "Duration", value: "4.82s" },
];

export const traceUser = "user: caseworker-214";

export const evalStats = [
  { label: "Correctness", value: "0.94" },
  { label: "Groundedness", value: "0.97" },
];

export const evalRuns = [
  { name: "prompt v13", value: 0.94, label: "0.94", strong: true },
  { name: "prompt v12", value: 0.88, label: "0.88" },
  { name: "prompt v11", value: 0.81, label: "0.81" },
];

export const evalScores = [
  { name: "llm-as-a-judge", value: 0.94, label: "1,200 scored" },
  { name: "annotation queue", value: 0.62, label: "240 reviewed" },
];

export const guardrailRows = [
  { rule: "pii", action: "Redact" },
  { rule: "secrets", action: "Block" },
  { rule: "prompt-injection", action: "Log" },
  { rule: "keyword-list", action: "Block" },
];

export const gatewayStats = [
  { label: "Gateway keys", value: "128" },
  { label: "Approved models", value: "6" },
];

export type PanelRow = { label: string; value: string; flag?: boolean };

export const boundaryStats = [
  { label: "Telemetry", value: "None" },
  { label: "Vendor access", value: "None" },
];

export const boundaryRows: PanelRow[] = [
  { label: "Langfuse Web and Worker", value: "your registry" },
  { label: "Postgres", value: "in network" },
  { label: "ClickHouse", value: "in network" },
  { label: "Redis", value: "in network" },
  { label: "Blob storage", value: "S3-compatible" },
  { label: "Model endpoint", value: "optional" },
];

export const hardeningStats = [
  { label: "Crypto", value: "FIPS 140-3" },
  { label: "Base image", value: "UBI 9" },
];

export const hardeningRows: PanelRow[] = [
  { label: "cmvp #5573", value: "approved" },
  { label: "cmvp #5247", value: "approved" },
  { label: "md5", value: "refused", flag: true },
  { label: "user", value: "non-root" },
  { label: "package manager", value: "none" },
];

export const openStats = [
  { label: "License", value: "MIT" },
  { label: "Integrations", value: "100+" },
];

export const openRows: PanelRow[] = [
  { label: "Tracing", value: "OpenTelemetry" },
  { label: "Models", value: "your choice" },
  { label: "Deployment", value: "Helm, Compose" },
  { label: "Source", value: "GitHub" },
];

// Get started: three steps to the Government edition.
export const steps = {
  mirror: {
    title: "Mirror the images",
    body: "Copy the hardened web and worker images into your internal registry, or build them from source on Iron Bank base images.",
    href: "/self-hosting/configuration/hardening#hardened-images",
  },
  deploy: {
    title: "Deploy on FIPS-mode hosts",
    body: "Use the standard Helm chart. Postgres, ClickHouse, Redis and blob storage run inside your network, on validated modules.",
    href: "/self-hosting/configuration/fips-mode#fips-requirements",
  },
  configure: {
    title: "Set two variables",
    body: "Add your Government license key and turn on FIPS mode. Langfuse checks the modules at startup and fails closed.",
    href: "/self-hosting/configuration/fips-mode#enable-fips-mode",
  },
};

export type StepRow = { label: string; value: string };

export const mirrorRows: StepRow[] = [
  { label: "langfuse:4", value: "mirrored" },
  { label: "langfuse-worker:4", value: "mirrored" },
  { label: "Platforms", value: "amd64, arm64" },
];

export const deployRows: StepRow[] = [
  { label: "Host", value: "fips_enabled = 1" },
  { label: "Postgres", value: "scram-sha-256" },
  { label: "ClickHouse", value: "in network" },
  { label: "Redis", value: "in network" },
  { label: "Blob storage", value: "S3-compatible" },
];

export const configureVars: StepRow[] = [
  { label: "LANGFUSE_EE_LICENSE_KEY", value: "lf_gov_••••••••" },
  { label: "LANGFUSE_REQUIRE_FIPS", value: "true" },
];
