// Copy and mock data for the Langfuse Government landing page (/government).
// Markdown for agents and .md consumers lives in md-override/government.md.
// Keep user-facing copy in both files in sync.
//
// Claims rules for this page: say "FIPS validated cryptographic modules" and
// "Iron Bank-hardened UBI 9 images". Never say Langfuse is FIPS validated or
// certified, and never claim FedRAMP, NIST 800-53 compliance, STIG, CIS or
// impact levels.

import type {
  FeatureCard,
  FeatureSketch,
  ValuePropText,
} from "@/components/gateway/content";
import type { CustomLogo } from "@/components/shared/EnterpriseLogoGrid";
import type { FAQItem } from "@/components/shared/FAQAccordion";
import allocoreLogo from "./img/allocore.png";
import asuLogo from "./img/asu.png";
import californiaOdiLogo from "./img/california-odi.png";
import govtechLogo from "./img/govtech.png";
import caryLogo from "./img/town-of-cary.png";

// Government license keys come from the public sector team.
export const TALK_TO_US_HREF = "/talk-to-us?deployment=self-hosted";
export const AIR_GAPPED_HREF =
  "/resources/engineering/air-gapped-llm-observability";
export const DOCS_HREF =
  "/self-hosting/configuration/hardening#hardening-for-government";

// Display heights balance the marks optically; wide wordmarks sit lower.
export const customerLogos: CustomLogo[] = [
  { name: "GovTech Singapore", logo: govtechLogo, displayHeight: 34 },
  { name: "Allocore", logo: allocoreLogo, displayHeight: 18 },
  { name: "Arizona State University", logo: asuLogo, displayHeight: 36 },
  { name: "Town of Cary", logo: caryLogo, displayHeight: 30 },
  {
    name: "California Office of Data and Innovation",
    logo: californiaOdiLogo,
    displayHeight: 32,
  },
];

export type GovernmentPanel =
  | "trace"
  | "evals"
  | "alert"
  | "gateway"
  | "boundary"
  | "open";

export type GovernmentValueProp = {
  title: string;
  body: ValuePropText[];
  panel: GovernmentPanel;
};

// "Deploy high-quality AI agents, without data leaving your environment."
export const valueProps: GovernmentValueProp[] = [
  {
    title: "Account for every AI decision",
    panel: "trace",
    body: [
      "Every model call, agent step and ",
      { text: "AI Gateway", href: "/gateway" },
      " request is a ",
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
      " as ",
      {
        text: "experiments",
        href: "/docs/evaluation/experiments/experiments-via-ui",
      },
      " on datasets before release, ship prompts behind ",
      {
        text: "protected labels",
        href: "/docs/prompt-management/features/prompt-version-control#protected-prompt-labels",
      },
      ", and ",
      { text: "score", href: "/docs/evaluation/scores/overview" },
      " live traffic after it.",
    ],
  },
  {
    title: "Find and solve issues in real time",
    panel: "alert",
    body: [
      { text: "Topics", href: "/docs/observability/features/topics" },
      " group traces by the problems they share, ",
      {
        text: "dashboards",
        href: "/docs/metrics/features/custom-dashboards",
      },
      " track them over time, and ",
      { text: "alerts", href: "/docs/observability/features/alerts" },
      " notify your team when a metric crosses its threshold.",
    ],
  },
  {
    title: "Govern AI at the entry point",
    panel: "gateway",
    body: [
      "Route every model call from your apps and coding agents through the ",
      { text: "AI Gateway", href: "/docs/gateway/overview" },
      " on your infrastructure, with per-key ",
      { text: "model access", href: "/docs/gateway/features/models" },
      ", ",
      { text: "budgets", href: "/docs/gateway/features/budgets" },
      " and ",
      { text: "guardrails", href: "/docs/gateway/features/guardrails" },
      ".",
    ],
  },
  {
    title: "Runs inside your boundary",
    panel: "boundary",
    body: [
      "Every component runs in your network, ",
      { text: "fully air-gapped", href: AIR_GAPPED_HREF },
      ". No telemetry, no connection back.",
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

// One trace as the Langfuse trace view shows it: a tree of observations, each
// with latency and, for generations, tokens and cost.
export type TraceObservation = {
  name: string;
  type: "agent" | "retriever" | "generation" | "tool" | "guardrail";
  depth: number;
  latency: string;
  usage?: string;
  cost?: string;
  error?: boolean;
};

export const traceObservations: TraceObservation[] = [
  {
    name: "benefits-agent",
    type: "agent",
    depth: 0,
    latency: "4.82s",
    cost: "\u2211 $0.0214",
  },
  { name: "retrieve-policy", type: "retriever", depth: 1, latency: "0.61s" },
  {
    name: "llm-plan",
    type: "generation",
    depth: 1,
    latency: "1.34s",
    usage: "3,210 \u2192 184",
    cost: "$0.0081",
  },
  {
    name: "check-eligibility",
    type: "tool",
    depth: 2,
    latency: "0.88s",
  },
  {
    name: "llm-answer",
    type: "generation",
    depth: 1,
    latency: "1.71s",
    usage: "4,102 \u2192 428",
    cost: "$0.0133",
  },
  { name: "pii-check", type: "guardrail", depth: 1, latency: "0.04s" },
];

export const traceBadges = ["user: caseworker-214", "4.82s", "$0.0214"];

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

// One alert in its firing state: p95 latency of the eligibility tool.
export const alertStats = [
  { label: "p95 latency", value: "9.4s" },
  { label: "Threshold", value: "> 8s" },
];

// Hourly p95 latency in seconds, oldest first. The last points cross 8s.
export const alertSeries = [
  4.1, 4.4, 3.9, 4.6, 4.2, 4.8, 4.5, 5.1, 4.7, 5.4, 6.2, 7.1, 8.6, 9.4,
];
export const alertThreshold = 8;

export const alertChannels: PanelRow[] = [
  { label: "Slack", value: "sent" },
  { label: "PagerDuty", value: "paged" },
  { label: "Webhook", value: "sent" },
];

export type PanelRow = { label: string; value: string; flag?: boolean };

// Gateway keys: each app or team gets its own key and monthly budget.
export const gatewayStats = [
  { label: "Active keys", value: "38" },
  { label: "Blocked today", value: "12" },
];

export const gatewayKeys: PanelRow[] = [
  { label: "eligibility-service", value: "$1,000 / month" },
  { label: "contractor-temp", value: "revoked", flag: true },
  { label: "caseworker-app", value: "$500 / month" },
  { label: "coding-agents", value: "$200 / month" },
];

export const boundaryStats = [
  { label: "Telemetry", value: "None" },
  { label: "Vendor access", value: "None" },
];

export const boundaryRows: PanelRow[] = [
  { label: "Langfuse Web and Worker", value: "your registry" },
  { label: "Postgres and ClickHouse", value: "in network" },
  { label: "Redis", value: "in network" },
  { label: "Blob storage", value: "S3-compatible" },
  { label: "Model endpoint", value: "optional" },
];

export const openStats = [
  { label: "License", value: "MIT" },
  { label: "Integrations", value: "100+" },
];

export const openRows: PanelRow[] = [
  { label: "Tracing", value: "OpenTelemetry" },
  { label: "Models", value: "your choice" },
  { label: "Deployment", value: "Helm, Compose" },
  { label: "SDKs", value: "Python, JS/TS" },
  { label: "Source", value: "GitHub" },
];

// Customer quote. PLACEHOLDER: no government reference is cleared yet.
// Replace the bracketed values with the approved quote and attribution
// before this page ships.
export const customerQuote = {
  quote: "[Quote from GovTech Singapore]",
  attribution: "[Name], [Role] at GovTech Singapore",
  logo: govtechLogo,
  logoAlt: "GovTech Singapore logo",
  logoHeight: 44,
};

// Security and compliance: the Enterprise controls government teams buy.

export const airGappedCard = {
  title: "Air-gapped deployment",
  description:
    "Install and run with no internet connection. Every component runs in your network, and nothing is sent to Langfuse.",
  href: AIR_GAPPED_HREF,
  hub: "Your network",
  chips: [
    "Langfuse Web",
    "Worker",
    "Postgres",
    "ClickHouse",
    "Redis",
    "Blob storage",
  ],
};

// What a security review checks first.
export const featureCardsReview: FeatureCard[] = [
  {
    title: "Validated cryptography",
    description:
      "FIPS mode runs Langfuse's cryptography on FIPS 140-3 validated modules in approved mode, and refuses to start when it cannot.",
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
      "Web and worker images are built on Iron Bank-hardened Red Hat UBI 9. Non-root, no package manager, and every package visible to your scanners.",
    href: "/self-hosting/configuration/hardening#hardened-images",
    sketch: {
      kind: "keys",
      group: "registry",
      heading: "Image",
      rows: [
        { label: "base", value: "ubi9, iron bank", tone: "ok" },
        { label: "user", value: "non-root", tone: "ok" },
        { label: "package manager", value: "none", tone: "ok" },
      ],
    },
  },
  {
    title: "Zero telemetry",
    description:
      "A deployment with a Government license key never sends telemetry. No vendor access, no connection back.",
    href: "/self-hosting/security/telemetry#can-i-disable-telemetry",
    sketch: {
      kind: "keys",
      group: "outbound",
      heading: "To Langfuse",
      rows: [
        { label: "telemetry", value: "never", tone: "ok" },
        { label: "vendor access", value: "none", tone: "ok" },
        { label: "connection back", value: "none", tone: "ok" },
      ],
    },
  },
];

export const featureCardsAccess: FeatureCard[] = [
  {
    title: "Project-level RBAC",
    description:
      "Give each member a role per project, from viewer to owner, so teams only see their own traces.",
    href: "/docs/administration/rbac",
    sketch: {
      kind: "keys",
      group: "project",
      heading: "Roles",
      rows: [
        { label: "j.rivera", value: "owner", tone: "ok" },
        { label: "a.chen", value: "member" },
        { label: "m.okafor", value: "viewer" },
      ],
    },
  },
  {
    title: "Audit logs",
    description:
      "Record who changed and who read what, including trace access, and export the log for review.",
    href: "/docs/administration/audit-logs",
    sketch: {
      kind: "keys",
      group: "organization",
      heading: "Audit log",
      rows: [
        { label: "prompt.update", value: "j.rivera" },
        { label: "trace.read", value: "a.chen" },
        { label: "apiKey.delete", value: "admin" },
      ],
    },
  },
  {
    title: "SCIM and IAM auth",
    description:
      "Provision users and roles from your identity provider, and connect to storage and models with IAM roles instead of keys.",
    href: "/docs/administration/scim-and-org-api",
    sketch: {
      kind: "keys",
      group: "identity",
      heading: "Access",
      rows: [
        { label: "scim", value: "synced", tone: "ok" },
        { label: "sso", value: "enforced", tone: "ok" },
        { label: "s3", value: "iam role", tone: "ok" },
      ],
    },
  },
];

export const featureCardsOperate: FeatureCard[] = [
  {
    title: "Hardening",
    description:
      "Harden the deployment for your assessment: SSO-only sign-in, session lifetimes, outbound URL allowlists and data retention.",
    href: "/self-hosting/configuration/hardening",
    sketch: {
      kind: "keys",
      group: "langfuse",
      heading: "Hardening",
      rows: [
        { label: "sign-up", value: "disabled", tone: "ok" },
        { label: "outbound", value: "allowlist", tone: "ok" },
        { label: "retention", value: "90 days" },
      ],
    },
  },
  {
    title: "Support",
    description:
      "Named engineers help you deploy and operate Langfuse inside your boundary, in a dedicated Slack or Teams channel.",
    href: "/support",
    sketch: {
      kind: "keys",
      group: "enterprise",
      heading: "Support",
      rows: [
        { label: "onboarding", value: "included", tone: "ok" },
        { label: "channel", value: "slack, teams" },
        { label: "security review", value: "supported", tone: "ok" },
      ],
    },
  },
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
    cta: { text: "Get a license key \u2192", href: TALK_TO_US_HREF },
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

// FAQ. Answers support [label](url) links.
export const faqs: FAQItem[] = [
  {
    question: "Is Langfuse FIPS certified?",
    answer:
      "The FIPS program validates cryptographic modules, not products. In [FIPS mode](/self-hosting/configuration/fips-mode), Langfuse runs its cryptography on FIPS 140-3 validated modules in approved mode, and checks this at startup.",
  },
  {
    question: "What happens to our data?",
    answer:
      "It stays on your infrastructure. Langfuse has no access, and a deployment with a Government license key sends [no telemetry](/self-hosting/security/telemetry#can-i-disable-telemetry).",
  },
  {
    question: "What infrastructure do we have to provide?",
    answer:
      "Kubernetes or containers on FIPS-mode hosts, plus Postgres, Redis, ClickHouse and S3-compatible blob storage. See the [requirements](/self-hosting/configuration/fips-mode#fips-requirements).",
  },
  {
    question: "What does it cost?",
    answer:
      "Government is its own plan with custom pricing. [Talk to us](/talk-to-us?deployment=self-hosted).",
  },
];

export const newsletterSketch = {
  kind: "keys",
  group: "langfuse",
  heading: "Newsletter",
  rows: [
    { label: "features", value: "new", tone: "ok" },
    { label: "releases", value: "new", tone: "ok" },
  ],
} satisfies FeatureSketch;
