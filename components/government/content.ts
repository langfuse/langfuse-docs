// Copy and sketch data for the Langfuse for Government landing page (/government).
// Markdown for agents and .md consumers lives in md-override/government.md.
// Keep user-facing copy in both files in sync.

import type { FAQItem } from "@/components/shared/FAQAccordion";
import type {
  FeatureCard,
  FeatureSketch,
  ValuePropText,
} from "@/components/gateway/content";

export const SALES_HREF = "/talk-to-us?deployment=self-hosted";

/** Facts shown in the band under the hero, in place of customer logos. */
export const proofPoints = [
  { value: "FIPS 140-3", label: "validated cryptographic modules" },
  { value: "Iron Bank", label: "hardened UBI 9 base images" },
  { value: "0", label: "telemetry sent to Langfuse" },
  { value: "MIT", label: "licensed open source core" },
];

export type GovValueProp = {
  title: string;
  body: ValuePropText[];
  /** Evidence shown in the panel: a caption and mono lines. */
  evidence: {
    title: string;
    note: string;
    lines: { text: string; tone?: "comment" | "ok" | "error" }[];
  };
};

export const valueProps: GovValueProp[] = [
  {
    title: "Sovereignty",
    body: [
      "Your prompts, traces and evaluations never leave your environment. A ",
      {
        text: "Government license key",
        href: "/self-hosting/license-key#government",
      },
      " sends ",
      {
        text: "no telemetry",
        href: "/self-hosting/security/telemetry#can-i-disable-telemetry",
      },
      ", there is no vendor access, and ",
      {
        text: "evaluations",
        href: "/resources/engineering/air-gapped-llm-observability#model-endpoint",
      },
      " run against model endpoints inside your boundary.",
    ],
    evidence: {
      title: "Outbound connections",
      note: "Government key",
      lines: [
        { text: "# Data leaving your boundary", tone: "comment" },
        { text: "telemetry            none", tone: "ok" },
        { text: "vendor access        none", tone: "ok" },
        { text: "" },
        { text: "# Where your data lives", tone: "comment" },
        { text: "traces, scores       ClickHouse Government" },
        { text: "prompts, users       your Postgres" },
        { text: "media, exports       your object storage" },
        { text: "evals                your model endpoints" },
      ],
    },
  },
  {
    title: "Provable hardening",
    body: [
      "Hardening your assessor can check. ",
      { text: "FIPS mode", href: "/self-hosting/configuration/fips-mode" },
      " runs all cryptography on FIPS 140-3 validated modules in approved mode and refuses to start if it can't. The ",
      {
        text: "images",
        href: "/self-hosting/configuration/hardening#hardened-images",
      },
      " are built on Iron Bank-hardened Red Hat UBI 9.",
    ],
    evidence: {
      title: "FIPS check",
      note: "langfuse-web",
      lines: [
        { text: "$ cat /proc/sys/crypto/fips_enabled" },
        { text: "1", tone: "ok" },
        { text: "" },
        { text: '$ node -p "crypto.getFips()"' },
        { text: "1", tone: "ok" },
        { text: "" },
        { text: "$ node -e \"crypto.createHash('md5')\"" },
        { text: "Error: ... unsupported", tone: "error" },
        { text: "" },
        { text: "# OpenSSL FIPS Provider   CMVP #5573", tone: "comment" },
        { text: "# Go Cryptographic Module CMVP #5247", tone: "comment" },
      ],
    },
  },
  {
    title: "The full platform",
    body: [
      "The same Langfuse commercial AI teams use, with nothing stripped out: ",
      { text: "agent tracing", href: "/docs/observability/overview" },
      ", ",
      { text: "evaluations", href: "/docs/evaluation/overview" },
      ", ",
      {
        text: "prompt management",
        href: "/docs/prompt-management/overview",
      },
      " and the AI Gateway, plus every ",
      {
        text: "Enterprise control",
        href: "/self-hosting/license-key#included-features",
      },
      ".",
    ],
    evidence: {
      title: "Trace",
      note: "case-intake-agent",
      lines: [
        { text: "agent-run                         4.2s" },
        { text: "├─ retrieve-policy-docs           0.6s" },
        { text: "├─ llm: draft-response            2.9s" },
        { text: "│  └─ prompt: intake-v12" },
        { text: "└─ tool: create-case-record       0.4s" },
        { text: "" },
        { text: "# Scores", tone: "comment" },
        { text: "correctness (llm-as-a-judge)      0.92", tone: "ok" },
        { text: "pii-in-output (annotation)        none", tone: "ok" },
      ],
    },
  },
  {
    title: "Open and inspectable",
    body: [
      "Open source you can read, on open standards you already use. The core is ",
      {
        text: "MIT-licensed",
        href: "https://github.com/langfuse/langfuse/blob/main/LICENSE",
      },
      ", ",
      {
        text: "OpenTelemetry-native",
        href: "/integrations/native/opentelemetry",
      },
      " and works with ",
      { text: "100+ frameworks and models", href: "/integrations" },
      ", including the ones authorized in your enclave.",
    ],
    evidence: {
      title: "Instrumentation",
      note: "OpenTelemetry",
      lines: [
        { text: "# Point any OTel exporter at your instance", tone: "comment" },
        {
          text: "OTEL_EXPORTER_OTLP_ENDPOINT=https://langfuse.internal/api/public/otel",
        },
        { text: "" },
        { text: "# Works with what is authorized for you", tone: "comment" },
        { text: "frameworks   LangGraph, OpenAI Agents, Pydantic AI, ..." },
        { text: "models       any OpenAI-compatible endpoint" },
        { text: "source       github.com/langfuse/langfuse" },
      ],
    },
  },
];

/** Wide card at the top of the feature grid: what the platform includes. */
export const platformCard = {
  title: "The full Langfuse platform",
  description:
    "Trace every model call and agent step, score quality, manage prompts, and track cost and latency. No usage, user or project limits.",
  href: "/docs",
  hub: "Langfuse",
  chips: [
    "Tracing",
    "Sessions",
    "LLM-as-a-judge",
    "Annotation queues",
    "Datasets",
    "Experiments",
    "Prompt management",
    "Dashboards",
    "AI Gateway",
  ],
};

export const featureCardsTop: FeatureCard[] = [
  {
    title: "FIPS mode",
    description:
      "All cryptography runs on FIPS 140-3 validated modules in approved mode. Langfuse refuses to start when it can't.",
    href: "/self-hosting/configuration/fips-mode",
    sketch: {
      kind: "keys",
      group: "web + worker",
      heading: "FIPS mode",
      rows: [
        { label: "openssl", value: "#5573", tone: "ok" },
        { label: "go crypto", value: "#5247", tone: "ok" },
        { label: "md5", value: "refused", tone: "error" },
      ],
    },
  },
  {
    title: "Hardened images",
    description:
      "Built on Iron Bank-hardened Red Hat UBI 9. Non-root, no package manager, and your scanners see every package.",
    href: "/self-hosting/configuration/hardening#hardened-images",
    sketch: {
      kind: "keys",
      group: "langfuse/langfuse",
      heading: "Image",
      rows: [
        { label: "base", value: "ubi9 9.8", tone: "ok" },
        { label: "user", value: "1001" },
        { label: "pkg manager", value: "none", tone: "ok" },
      ],
    },
  },
  {
    title: "Zero telemetry",
    description:
      "Deployments with a Government key send nothing back to Langfuse, whatever other settings say.",
    href: "/self-hosting/security/telemetry#can-i-disable-telemetry",
    sketch: {
      kind: "models",
      rows: [
        { label: "telemetry", on: false },
        { label: "vendor-access", on: false },
        { label: "egress-allowlist", on: true },
      ],
    },
  },
];

export const featureCardsBottom: FeatureCard[] = [
  {
    title: "Air-gapped deployment",
    description:
      "Install and run with no internet connection. Mirror the images into your registry and restrict outbound calls with URL allowlists.",
    href: "/resources/engineering/air-gapped-llm-observability",
    sketch: {
      kind: "hosting",
      options: [
        { label: "Registry", detail: "mirrored" },
        { label: "Internet", detail: "not needed" },
      ],
    },
  },
  {
    title: "Runs on ClickHouse Government",
    description:
      "Traces sit on ClickHouse Government, the hardened, self-managed database edition, supported by the same vendor.",
    href: "/pricing-self-host#government",
    sketch: {
      kind: "keys",
      group: "clickhouse government",
      heading: "Trace store",
      rows: [
        { label: "traces", value: "self-managed", tone: "ok" },
        { label: "scores", value: "self-managed", tone: "ok" },
        { label: "support", value: "clickhouse" },
      ],
    },
  },
  {
    title: "Enterprise governance",
    description:
      "Audit logs, project-level RBAC, SCIM, SSO enforcement, data retention and server-side data masking, all included.",
    href: "/self-hosting/license-key#included-features",
    sketch: {
      kind: "keys",
      group: "organization",
      heading: "Governance",
      rows: [
        { label: "audit-logs", value: "on", tone: "ok" },
        { label: "sso", value: "enforced", tone: "ok" },
        { label: "retention", value: "90d" },
      ],
    },
  },
];

// Deploy section: the sketch next to the three steps.
export const deploySketch = {
  kind: "hosting",
  options: [
    { label: "Langfuse", detail: "Government key" },
    { label: "ClickHouse", detail: "Government" },
  ],
} satisfies FeatureSketch;

export const deploySteps = [
  {
    title: "Get a Government key",
    body: "Talk to our public sector team. We issue trial and production keys.",
    links: [{ label: "License keys", href: "/self-hosting/license-key" }],
  },
  {
    title: "Deploy on FIPS-mode hosts",
    body: "Use the standard Helm chart, Docker Compose or Terraform templates, with ClickHouse Government underneath. Mirror the images into your registry.",
    links: [
      { label: "Helm", href: "/self-hosting/deployment/kubernetes-helm" },
      {
        label: "Requirements",
        href: "/self-hosting/configuration/fips-mode#fips-requirements",
      },
    ],
  },
  {
    title: "Set two variables",
    body: "Add the key and turn on FIPS mode on the web and worker containers. A running container has passed the FIPS checks.",
    links: [
      {
        label: "Enable FIPS mode",
        href: "/self-hosting/configuration/fips-mode#enable-fips-mode",
      },
    ],
  },
];

export const deployEnv = [
  "LANGFUSE_EE_LICENSE_KEY=lf_gov_...",
  "LANGFUSE_REQUIRE_FIPS=true",
];

export const governmentFaqs: FAQItem[] = [
  {
    question: "Is Langfuse FIPS certified?",
    answer:
      "No product is. The Cryptographic Module Validation Program validates cryptographic modules, not products. In [FIPS mode](/self-hosting/configuration/fips-mode), Langfuse runs its cryptography on FIPS 140-3 validated modules (CMVP #5573 and #5247) in approved mode and checks this at startup.",
  },
  {
    question: "What data leaves our environment?",
    answer:
      "None. Traces, prompts and evaluation data stay in your databases and object storage. Deployments with a Government key send no [telemetry](/self-hosting/security/telemetry#can-i-disable-telemetry), and Langfuse has no access to your instance.",
  },
  {
    question: "Can it run fully air-gapped?",
    answer:
      "Yes. Mirror the images into your registry; nothing calls out. Evaluations that use a model need a model endpoint reachable inside your environment. See [air-gapped LLM observability](/resources/engineering/air-gapped-llm-observability).",
  },
  {
    question: "What do we need to provide?",
    answer:
      "Kubernetes or containers on hosts booted in FIPS mode, Postgres, Redis, S3-compatible object storage, and ClickHouse Government. You run those supporting services on validated modules. See the [FIPS requirements](/self-hosting/configuration/fips-mode#fips-requirements).",
  },
  {
    question: "Which models and frameworks does it work with?",
    answer:
      "Any. Langfuse is OpenTelemetry-native with 100+ [integrations](/integrations), and connects to any model endpoint authorized in your environment.",
  },
  {
    question: "How is this different from open source Langfuse?",
    answer:
      "The open source core is free and always will be, and many teams start there. Government adds what a program is accountable for: audit logs, project-level access control, retention policies, server-side masking, a FIPS mode that enforces itself, and a vendor with a support SLA. See [license keys](/self-hosting/license-key).",
  },
];
