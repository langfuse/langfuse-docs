// Copy and mock data for the Langfuse for Government landing page (/government).
// Markdown for agents and .md consumers lives in md-override/government.md.
// Keep user-facing copy in both files in sync.
//
// Claims rules for this page: say "FIPS 140-3 validated cryptographic modules
// in approved mode" and "Iron Bank-hardened UBI 9 images". Never say Langfuse
// is FIPS validated or certified, never claim FedRAMP, NIST 800-53, STIG, CIS
// or impact levels, and always label the AI Gateway as beta. No customer names
// for government until a reference is cleared.

import type { FAQItem } from "@/components/shared/FAQAccordion";
import type {
  FeatureCard,
  FeatureSketch,
  ValuePropText,
} from "@/components/gateway/content";

export const TALK_TO_US_HREF = "/talk-to-us?deployment=self-hosted";
export const AIR_GAPPED_GUIDE_HREF =
  "/resources/engineering/air-gapped-llm-observability";

export const heroLogoNames = [
  "Merck",
  "Cisco",
  "Intuit",
  "Samsara",
  "Trade Republic",
  "SumUp",
  "Canva",
  "Ramp",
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

export type GovernmentValueProp = {
  title: string;
  beta?: boolean;
  body: ValuePropText[];
  panel: "trace" | "evals" | "gateway" | "governance";
};

export const valueProps: GovernmentValueProp[] = [
  {
    title: "Account for every AI decision",
    panel: "trace",
    body: [
      "Know who, what, when and why for every model call and every step an agent takes. ",
      { text: "Traces", href: "/docs/observability/overview" },
      ", sessions and users are stored in your own databases.",
    ],
  },
  {
    title: "Prove quality before and after release",
    panel: "evals",
    body: [
      "Catch the mistake before the public does, and keep the evidence that you checked. Run ",
      { text: "evaluations", href: "/docs/evaluation/overview" },
      " with LLM-as-a-Judge, annotation queues and experiments on datasets, and release ",
      {
        text: "prompt versions",
        href: "/docs/prompt-management/overview",
      },
      " with protected labels.",
    ],
  },
  {
    title: "Control AI at the entry point",
    beta: true,
    panel: "gateway",
    body: [
      "Route model calls from apps and coding agents through the ",
      { text: "AI Gateway", href: "/gateway" },
      ". Hand out gateway keys instead of provider keys, approve models, set budgets and add ",
      { text: "guardrails", href: "/docs/gateway/features/guardrails" },
      " for PII and secrets. Every call becomes a trace.",
    ],
  },
  {
    title: "Govern who sees what",
    panel: "governance",
    body: [
      "The same Langfuse commercial AI teams use, with every Enterprise control: ",
      { text: "audit logs", href: "/docs/administration/audit-logs" },
      ", project-level RBAC, SCIM, SSO enforcement, ",
      {
        text: "data retention",
        href: "/docs/administration/data-retention",
      },
      " and server-side masking. No usage, user or project limits.",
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

export const auditRows = [
  { actor: "j.rivera", action: "prompt.update", target: "label: production" },
  { actor: "scim", action: "member.create", target: "role: viewer" },
  { actor: "a.chen", action: "trace.read", target: "case-88412" },
  { actor: "admin", action: "retention.update", target: "90 days" },
  { actor: "m.okafor", action: "apiKey.delete", target: "ci-release" },
];

// Feature grid: the security half of the offer.
export const licenseCard = {
  title: "Government license key",
  description:
    "One key turns a standard Langfuse deployment into the Government edition: everything in Enterprise, plus FIPS mode and no telemetry.",
  href: "/self-hosting/license-key#government",
  hub: "lf_gov_ key",
  chips: [
    "Enterprise features",
    "FIPS mode",
    "Hardened images",
    "No telemetry",
    "Enterprise support",
  ],
};

export const featureCardsTop: FeatureCard[] = [
  {
    title: "FIPS mode",
    description:
      "Runs all of Langfuse's cryptography on FIPS 140-3 validated modules in approved mode, and refuses to start when it cannot.",
    href: "/self-hosting/configuration/fips-mode",
    sketch: {
      kind: "keys",
      group: "startup",
      heading: "FIPS check",
      rows: [
        { label: "cmvp #5573", value: "approved", tone: "ok" },
        { label: "cmvp #5247", value: "approved", tone: "ok" },
        { label: "md5", value: "refused", tone: "error" },
      ],
    },
  },
  {
    title: "Hardened images",
    description:
      "Web and worker images are built on Iron Bank-hardened Red Hat UBI 9, run as non-root, and ship no package manager, curl or Python.",
    href: "/self-hosting/configuration/hardening#hardened-images",
    sketch: {
      kind: "keys",
      group: "langfuse-web",
      heading: "Image",
      rows: [
        { label: "base", value: "ubi9" },
        { label: "user", value: "1001", tone: "ok" },
        { label: "package manager", value: "none", tone: "ok" },
      ],
    },
  },
  {
    title: "No telemetry",
    description:
      "A Government license sends no telemetry to Langfuse, whatever other flags are set. No vendor access, no connection back.",
    href: "/self-hosting/security/telemetry",
    sketch: {
      kind: "keys",
      group: "outbound",
      heading: "Telemetry",
      rows: [
        { label: "usage data", value: "none", tone: "ok" },
        { label: "vendor access", value: "none", tone: "ok" },
        { label: "release check", value: "offline-safe" },
      ],
    },
  },
];

export const featureCardsBottom: FeatureCard[] = [
  {
    title: "Air-gapped deployment",
    description:
      "Install and run with no internet connection. Mirror the images into your own registry and deploy with Docker Compose or Helm.",
    href: AIR_GAPPED_GUIDE_HREF,
    sketch: {
      kind: "hosting",
      options: [
        { label: "Helm", detail: "kubernetes" },
        { label: "Compose", detail: "docker" },
      ],
    },
  },
  {
    title: "Access control",
    description:
      "Disable open sign-up, enforce SSO with your identity provider, and restrict where Langfuse may connect with outbound URL allowlists.",
    href: "/self-hosting/configuration/hardening#access",
    sketch: {
      kind: "keys",
      group: "organization",
      heading: "Access",
      rows: [
        { label: "sso", value: "enforced", tone: "ok" },
        { label: "sign-up", value: "disabled", tone: "ok" },
        { label: "outbound", value: "allowlist" },
      ],
    },
  },
  {
    title: "Open and inspectable",
    description:
      "MIT-licensed core your assessor can read. OpenTelemetry-native, with 100+ integrations and whichever models are authorized in your enclave.",
    href: "/handbook/chapters/open-source",
    sketch: {
      kind: "keys",
      group: "langfuse",
      heading: "Source",
      rows: [
        { label: "license", value: "MIT", tone: "ok" },
        { label: "tracing", value: "otel", tone: "ok" },
        { label: "integrations", value: "100+" },
      ],
    },
  },
];

// How it works: three steps to the Government edition.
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

// What runs where, from the air-gapped guide.
export const components = [
  {
    title: "Langfuse Web and Worker",
    body: "Container images mirrored to your internal registry",
  },
  {
    title: "Postgres, Redis or Valkey",
    body: "Self-managed, or a managed service in your environment",
  },
  {
    title: "ClickHouse",
    body: "Self-managed, for example with the ClickHouse Kubernetes Operator",
  },
  { title: "Blob storage", body: "Any S3-compatible store inside the network" },
  {
    title: "SDKs and OpenTelemetry",
    body: "Your applications send traces to the internal Langfuse URL",
  },
  {
    title: "Model endpoint",
    body: "Optional, for LLM-as-a-Judge, the Playground and the AI Gateway",
  },
];

export const componentsSketch = {
  kind: "hosting",
  options: [
    { label: "Your network", detail: "everything" },
    { label: "Langfuse", detail: "nothing" },
  ],
} satisfies FeatureSketch;

export const contactSketch = {
  kind: "keys",
  group: "public sector",
  heading: "Government",
  rows: [
    { label: "trial key", value: "available", tone: "ok" },
    { label: "support", value: "named team", tone: "ok" },
  ],
} satisfies FeatureSketch;

export const governmentFaqs: FAQItem[] = [
  {
    question: "Does Langfuse need internet access?",
    answer:
      "No. Langfuse does not require internet access. The release check fails gracefully, and deployments with a Government license send no telemetry. See the [list of hostnames Langfuse contacts](/self-hosting/security/telemetry#hostnames) to configure an egress firewall.",
  },
  {
    question: "Is Langfuse FIPS certified?",
    answer:
      "The Cryptographic Module Validation Program validates modules, not products, so Langfuse holds no certificate of its own. In FIPS mode, Langfuse uses validated modules (CMVP #5573 and #5247) in approved mode and checks this at startup. The host must boot in FIPS mode, and you run Postgres, ClickHouse, Redis, blob storage and TLS termination on validated modules. [FIPS mode](/self-hosting/configuration/fips-mode).",
  },
  {
    question: "Is Langfuse FedRAMP authorized?",
    answer:
      "FedRAMP authorizes cloud services. Langfuse for Government is self-hosted software that runs in your own authorized environment, so it becomes part of your system's authorization boundary.",
  },
  {
    question: "Which features need a model endpoint?",
    answer:
      "Tracing, prompt management, datasets, dashboards, annotation queues and scores work without model access. LLM-as-a-Judge, the Playground, prompt experiments and the AI Gateway need a model endpoint reachable inside your network, such as an internally hosted model behind an OpenAI-compatible API. [What needs a model endpoint](/resources/engineering/air-gapped-llm-observability#model-endpoint).",
  },
  {
    question: "Are the hardened images available for arm64?",
    answer:
      "Yes, the images are published for linux/amd64 and linux/arm64. The FIPS certificate's tested environments list Red Hat Enterprise Linux 9 on x86_64 and IBM platforms, so confirm other hosts and arm64 with your assessor.",
  },
  {
    question: "How is Langfuse for Government priced?",
    answer:
      "Government is its own plan with custom pricing, listed on the [self-hosted pricing page](/pricing-self-host). [Talk to us](/talk-to-us?deployment=self-hosted) for a trial or production Government key.",
  },
];
