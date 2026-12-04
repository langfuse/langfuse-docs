// Copy and mock data for the Langfuse for Government landing page (/government).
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
import allocoreLogo from "./img/allocore.png";
import asuLogo from "./img/asu.png";
import californiaOdiLogo from "./img/california-odi.png";
import govtechLogo from "./img/govtech.png";
import caryLogo from "./img/town-of-cary.png";

export const START_FREE_HREF = "/self-hosting";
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
  | "issues"
  | "boundary"
  | "open";

export type GovernmentValueProp = {
  title: string;
  body: ValuePropText[];
  panel: GovernmentPanel;
};

// "Deliver high-quality agents, without data leaving your environment."
export const valueProps: GovernmentValueProp[] = [
  {
    title: "Account for every AI call",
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
    title: "Find and solve issues in real time",
    panel: "issues",
    body: [
      { text: "Topics", href: "/docs/observability/features/topics" },
      " group traces by the problems they share, and ",
      { text: "alerts", href: "/docs/observability/features/alerts" },
      " notify your team when a metric crosses its threshold.",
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

export const issuesStats = [
  { label: "Alerts firing", value: "1" },
  { label: "Issue topics", value: "14" },
];

export const issuesRows: PanelRow[] = [
  { label: "Eligibility tool timeout", value: "64 traces", flag: true },
  { label: "Outdated policy cited", value: "41 traces" },
  { label: "Missing case number", value: "27 traces" },
  { label: "Answer in wrong language", value: "12 traces" },
  { label: "Unclear next step", value: "9 traces" },
];

export type PanelRow = { label: string; value: string; flag?: boolean };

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

// Customer quotes. PLACEHOLDERS: no government reference is cleared yet.
// Replace every bracketed value with the approved quote and attribution
// before this page ships.
export const customerQuotes = [
  {
    org: "GovTech Singapore",
    logo: govtechLogo,
    logoHeight: 34,
    quote: "[Quote from GovTech Singapore]",
    person: "[Name], [Role]",
  },
  {
    org: "Allocore",
    logo: allocoreLogo,
    logoHeight: 18,
    quote: "[Quote from Allocore]",
    person: "[Name], [Role]",
  },
  {
    org: "Arizona State University",
    logo: asuLogo,
    logoHeight: 36,
    quote: "[Quote from Arizona State University]",
    person: "[Name], [Role]",
  },
];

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

export const featureCardsTop: FeatureCard[] = [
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

export const featureCardsBottom: FeatureCard[] = [
  {
    title: "NIST hardening",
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
    title: "FIPS compliance",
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

export const newsletterSketch = {
  kind: "keys",
  group: "langfuse",
  heading: "Newsletter",
  rows: [
    { label: "features", value: "new", tone: "ok" },
    { label: "releases", value: "new", tone: "ok" },
  ],
} satisfies FeatureSketch;
