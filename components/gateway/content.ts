// Copy and mock data for the AI Gateway landing page (/gateway).
// Markdown for agents and .md consumers lives in md-override/gateway.md.
// Keep user-facing copy in both files in sync.

export type ProviderIcon = {
  name: string;
  icon: string;
  /** Black logomark that needs inverting in dark mode. */
  monochrome?: boolean;
};

export const heroProviders: ProviderIcon[] = [
  {
    name: "Anthropic",
    icon: "/images/integrations/anthropic_icon.png",
    monochrome: true,
  },
  {
    name: "OpenAI",
    icon: "/images/integrations/openai_icon.svg",
    monochrome: true,
  },
  { name: "Google AI", icon: "/images/integrations/google_gemini_icon.svg" },
  { name: "Bedrock", icon: "/images/integrations/bedrock_icon.svg" },
  { name: "Azure", icon: "/images/integrations/microsoft_icon.svg" },
];

export const heroMoreProviders: ProviderIcon[] = [
  {
    name: "OpenRouter",
    icon: "/images/integrations/openrouter_icon.svg",
    monochrome: true,
  },
  { name: "xAI", icon: "/images/integrations/xai_icon.svg", monochrome: true },
  {
    name: "Vercel AI Gateway",
    icon: "/images/integrations/vercel_ai_gateway_icon.svg",
    monochrome: true,
  },
  { name: "Google Vertex AI", icon: "/images/integrations/vertexai_icon.png" },
];

export const customerLogoNames = [
  "Ramp",
  "Canva",
  "Expedia Group",
  "Pigment",
  "Khan Academy",
  "Hugging Face",
  "Intuit",
  "SumUp",
] as const;

/** A value prop's paragraph: plain text and linked phrases, in reading order. */
export type ValuePropText = string | { text: string; href: string };

export type ValueProp = {
  title: string;
  body: ValuePropText[];
  panel: "spend" | "budgets" | "models" | "routing" | "halo";
};

export const valueProps: ValueProp[] = [
  {
    title: "See all spend",
    panel: "spend",
    body: [
      "Monitor and govern all AI spend in real time, not when the monthly invoice arrives. The ",
      { text: "spend dashboard", href: "/docs/gateway/features/analytics" },
      " shows cost by model, user and key, ",
      {
        text: "attributed",
        href: "/docs/gateway/features/api-keys#key-metadata",
      },
      " to each person, service or team.",
    ],
  },
  {
    title: "Cap model costs",
    panel: "budgets",
    body: [
      "Set daily, weekly or monthly ",
      { text: "budgets", href: "/docs/gateway/features/budgets" },
      ". Requests stop at the limit, with ",
      {
        text: "email warnings",
        href: "/docs/gateway/features/budgets#email-alerts",
      },
      " at 85% and 95%.",
    ],
  },
  {
    title: "Govern access and data",
    panel: "models",
    body: [
      {
        text: "Approve models",
        href: "/docs/gateway/features/models#model-access-policies",
      },
      " centrally with access policies and limit each key to the models it needs. ",
      {
        text: "Revoke keys",
        href: "/docs/gateway/features/api-keys#key-types",
      },
      " instantly, decide which ",
      { text: "MCP servers", href: "/docs/gateway/features/mcp-gateway" },
      " and tools each team can call, and add ",
      { text: "guardrails", href: "/docs/gateway/features/guardrails" },
      " for PII and secrets.",
    ],
  },
  {
    title: "Keep agents running",
    panel: "routing",
    body: [
      "When a provider is down or rate limited, requests ",
      {
        text: "fall back",
        href: "/docs/gateway/features/virtual-models#routing",
      },
      " to the next model, without changing client code. ",
      {
        text: "Virtual models",
        href: "/docs/gateway/features/virtual-models",
      },
      " put one model name in front of several providers and split traffic between them by weight.",
    ],
  },
  {
    title: "Improve AI usage",
    panel: "halo",
    body: [
      "Learn what your teams use AI for, what works and what wastes money, so you can make it better. Every call becomes a ",
      {
        text: "Langfuse trace",
        href: "/docs/gateway/features/tracing#ingestion-modes",
      },
      " you can run ",
      { text: "evals", href: "/docs/evaluation/overview" },
      " on, or ",
      {
        text: "ask Halo",
        href: "/docs/api-and-data-platform/features/halo",
      },
      " about.",
    ],
  },
];

// Mock data for the product panels. Names, models and amounts are invented.
export const spendStats = [
  { label: "Total cost", value: "$1,366.92" },
  { label: "Requests", value: "19.23K" },
];

// Daily cost in dollars, Oct 5 to Nov 2.
export const spendBars = [
  59, 38, 50, 68, 58, 8, 0, 73, 81, 60, 80, 64, 1, 1, 53, 63, 40, 54, 78, 16, 0,
  80, 56, 68, 70, 72, 14, 14, 24,
];

export const spendBarLabels = [
  { text: "Oct 5", index: 0 },
  { text: "Oct 15", index: 10 },
  { text: "Oct 25", index: 20 },
  { text: "Nov 2", index: 28 },
];

export const topModels = [
  { name: "claude-sonnet", cost: 452.02 },
  { name: "claude-opus", cost: 434.49 },
  { name: "gpt-5.6", cost: 300.76 },
  { name: "gpt-5.3-codex", cost: 85.5 },
  { name: "gpt-5.6-terra", cost: 72.14 },
];

// One team's daily spend from Nov 1 to Nov 27, in relative units.
export const budgetChart = {
  team: "support",
  spent: 2340,
  budget: 2500,
  warnAt: 0.85,
  daily: [
    62, 48, 95, 110, 104, 30, 22, 96, 118, 101, 92, 88, 26, 18, 99, 112, 124,
    97, 90, 24, 20, 104, 131, 120, 95, 30, 61,
  ],
};

export const budgetRows = [
  { team: "support", spent: 2340, budget: 2500, highlight: true },
  { team: "platform", spent: 3900, budget: 5000 },
  { team: "growth", spent: 986, budget: 2000 },
  { team: "data", spent: 305, budget: 1500 },
];

export const keyStats = [
  { label: "Active keys", value: "46" },
  { label: "Shared provider keys", value: "0" },
];

export const gatewayKeys = [
  { name: "Priya – Claude Code", models: "anthropic-prod:*", revoked: false },
  {
    name: "support-bot",
    models: "anthropic-prod:claude-haiku*",
    revoked: false,
  },
  {
    name: "Amara – agents",
    models: "anthropic-prod:claude-sonnet*",
    revoked: false,
  },
  { name: "ci-release", models: "openai-prod:gpt-5*", revoked: false },
  { name: "Lukas – Claude Code", models: "anthropic-prod:*", revoked: true },
  {
    name: "contractor-q4",
    models: "anthropic-prod:claude-sonnet*",
    revoked: true,
  },
];

// One virtual model: a weighted primary step, a fallback step, and the attempts traced for it.
export const virtualModel = {
  id: "route:coding",
  steps: [
    {
      name: "Primary",
      note: "Traffic split by weight",
      targets: [
        { model: "anthropic-prod:claude-sonnet", weight: 70 },
        { model: "bedrock-prod:claude-sonnet", weight: 30 },
      ],
    },
    {
      name: "Fallback",
      note: "If step 1 fails",
      targets: [{ model: "azure-prod:claude-sonnet" }],
    },
  ] as {
    name: string;
    note: string;
    targets: { model: string; weight?: number }[];
  }[],
  attempts: [
    { target: "anthropic-prod:claude-sonnet", step: "Primary", status: "OK" },
    {
      target: "anthropic-prod:claude-sonnet",
      step: "Primary",
      status: "429",
      failed: true,
    },
    { target: "azure-prod:claude-sonnet", step: "Fallback", status: "OK" },
    { target: "bedrock-prod:claude-sonnet", step: "Primary", status: "OK" },
    { target: "anthropic-prod:claude-sonnet", step: "Primary", status: "OK" },
    { target: "bedrock-prod:claude-sonnet", step: "Primary", status: "OK" },
  ] as { target: string; step: string; status: string; failed?: boolean }[],
};

// Halo answering a question about the team's coding agent sessions.
export const halo = {
  question:
    "Which recurring coding agent workflows should we turn into a skill?",
  steps: [
    "Searched 19.23K coding agent traces",
    "Grouped 2,314 sessions by intent",
  ],
  intro: "Four workflows repeat across your team's coding agent sessions:",
  workflows: [
    { name: "Writing integration tests", sessions: 1240 },
    { name: "Debugging CI failures", sessions: 860, highlight: true },
    { name: "ClickHouse migrations", sessions: 610 },
    { name: "Docs after API changes", sessions: 420 },
  ],
  answer:
    "Debugging CI failures is the strongest candidate. Those sessions take 14 tool calls on average before a fix, and most of the steps are identical.",
  action: {
    title: "Create skill: debug-ci-failures",
    detail: "Draft a SKILL.md from 860 sessions",
  },
};

export type SketchTone = "ok" | "warn" | "error";

// What each feature-card drawing shows; the layout lives in GatewayFeatureSketch.
export type FeatureSketch =
  | {
      kind: "keys";
      group: string;
      heading: string;
      rows: { label: string; value: string; tone?: SketchTone }[];
    }
  | {
      kind: "budget";
      label: string;
      usedPercent: number;
      warnAtPercent: [number, number];
      warning: string;
    }
  | { kind: "spend"; points: number[]; highlight: number; tag: string[] }
  | { kind: "models"; rows: { label: string; on: boolean }[] }
  | { kind: "agents"; agents: string[]; result: string }
  | { kind: "tracing"; spans: { label: string; cost: string }[] }
  | { kind: "hosting"; options: { label: string; detail: string }[] };

export type FeatureCard = {
  title: string;
  description: string;
  href: string;
  sketch: FeatureSketch;
  /** Spans two of the three columns, with the text beside the drawing. */
  wide?: boolean;
};

export const providerCard = {
  title: "Your providers, one endpoint",
  description:
    "Connect your own provider accounts, with no markup on tokens. Each provider keeps its own API format.",
  href: "/docs/gateway/features/models#supported-providers",
  hub: "AI Gateway",
  chips: [
    "OpenAI",
    "Anthropic",
    "Alibaba Cloud (Model Studio)",
    "Amazon Bedrock",
    "Google AI Studio",
    "Google Vertex AI",
    "Microsoft Azure (Foundry)",
    "OpenRouter",
    "Vercel AI Gateway",
    "xAI",
  ],
  // Logo shown before each chip's name.
  icons: {
    OpenAI: "/images/integrations/openai_icon.svg",
    Anthropic: "/images/integrations/anthropic_icon.png",
    "Alibaba Cloud (Model Studio)": "/images/integrations/qwen_icon.png",
    "Amazon Bedrock": "/images/integrations/bedrock_icon.svg",
    "Google AI Studio": "/images/integrations/google_gemini_icon.svg",
    "Google Vertex AI": "/images/integrations/vertexai_icon.png",
    "Microsoft Azure (Foundry)": "/images/integrations/microsoft_icon.svg",
    OpenRouter: "/images/integrations/openrouter_icon.svg",
    "Vercel AI Gateway": "/images/integrations/vercel_ai_gateway_icon.svg",
    xAI: "/images/integrations/xai_icon.svg",
  } as Record<string, string>,
};

// Sits beside the provider card in the first row.
export const budgetsCard: FeatureCard = {
  title: "Budgets",
  description:
    "Avoid overspending by setting spend limits per key, per user, per group, or for the whole organization. Get notified before hitting the limit.",
  href: "/docs/gateway/features/budgets",
  sketch: {
    kind: "budget",
    label: "platform",
    usedPercent: 86,
    warnAtPercent: [85, 95],
    warning: "warning",
  },
};

export const featureCardsTop: FeatureCard[] = [
  {
    title: "Gateway keys",
    description:
      "Self-serve keys for every user, each traceable to its owner. Set an expiry or revoke a key to stop traffic instantly.",
    href: "/docs/gateway/features/api-keys",
    sketch: {
      kind: "keys",
      group: "platform",
      heading: "Gateway keys",
      rows: [
        { label: "maria", value: "active", tone: "ok" },
        { label: "ci-release", value: "service" },
        { label: "alex", value: "revoked", tone: "error" },
      ],
    },
  },
  {
    title: "Spend dashboard",
    description:
      "Real-time spend by model, provider, user and key, instead of a delayed monthly invoice. Get alerted when spend approaches or exceeds a threshold.",
    href: "/docs/gateway/features/analytics",
    sketch: {
      kind: "spend",
      points: [30, 42, 36, 55, 48, 66, 60, 78, 72, 90, 84, 100],
      highlight: 9,
      tag: ["30d cost", "$18,204"],
    },
  },
  {
    title: "Virtual models",
    description:
      "Route one model name across several providers. Split traffic by weight and fall back to the next model when a provider fails.",
    href: "/docs/gateway/features/virtual-models",
    sketch: {
      kind: "keys",
      group: "coding agent",
      heading: "route:coding",
      rows: [
        { label: "anthropic", value: "70%", tone: "ok" },
        { label: "bedrock", value: "30%", tone: "ok" },
        { label: "azure", value: "fallback", tone: "warn" },
      ],
    },
  },
];

export const featureCardsBottom: FeatureCard[] = [
  {
    title: "MCP Gateway",
    description:
      "Give agents one endpoint for your MCP servers. Decide which tools each team can call and trace every tool call.",
    href: "/docs/gateway/features/mcp-gateway",
    wide: true,
    sketch: {
      kind: "keys",
      group: "virtual MCP server",
      heading: "eng-bundle",
      rows: [
        { label: "create_pr", value: "allowed", tone: "ok" },
        { label: "get_issue", value: "allowed", tone: "ok" },
        { label: "delete_repo", value: "blocked", tone: "error" },
      ],
    },
  },
  {
    title: "Model controls",
    description:
      "Decide which models each group, user, or API key can call with model access policies and per-key patterns.",
    href: "/docs/gateway/features/models#model-access-policies",
    sketch: {
      kind: "models",
      rows: [
        { label: "openai:*", on: true },
        { label: "anthropic:*", on: true },
        { label: "openrouter:*", on: false },
      ],
    },
  },
  {
    title: "Guardrails",
    description:
      "Block, redact or log PII, secrets, prompt injection and custom patterns in requests and responses.",
    href: "/docs/gateway/features/guardrails",
    sketch: {
      kind: "keys",
      group: "organization",
      heading: "Guardrails",
      rows: [
        { label: "pii", value: "redact", tone: "ok" },
        { label: "secrets", value: "block", tone: "error" },
        { label: "prompt-injection", value: "log" },
      ],
    },
  },
  {
    title: "Native Langfuse integration",
    description:
      "Every call becomes a Langfuse trace in real time, with no code changes. Run evals and Topics on gateway traffic to learn how your teams use AI.",
    href: "/docs/gateway/features/tracing",
    wide: true,
    sketch: {
      kind: "tracing",
      spans: [
        { label: "opus", cost: "$4.2k" },
        { label: "sonnet", cost: "$1.1k" },
        { label: "gpt-5", cost: "$0.8k" },
      ],
    },
  },
];

// Drawing in the signup box: what an update email is about.
export const updatesSketch = {
  kind: "keys",
  group: "ai gateway",
  heading: "Updates",
  rows: [
    { label: "features", value: "new", tone: "ok" },
    { label: "providers", value: "new", tone: "ok" },
  ],
} satisfies FeatureSketch;

// Open source section: self-hosting in three steps, each linking to its docs.
export const openSource = {
  sketch: {
    kind: "hosting",
    options: [
      { label: "Cloud", detail: "managed" },
      { label: "Self-hosted", detail: "22 MB image" },
    ],
  } satisfies FeatureSketch,
  steps: [
    {
      title: "Deploy the gateway",
      body: "Ships with the Docker Compose setup and Helm chart.",
      links: [
        {
          label: "Docker Compose",
          href: "/self-hosting/deployment/docker-compose#ai-gateway",
        },
        {
          label: "Helm",
          href: "/self-hosting/deployment/kubernetes-helm#ai-gateway",
        },
      ],
    },
    {
      title: "Give it a public URL",
      body: "Serve it on its own host name over HTTPS.",
      links: [
        {
          label: "Public URL and TLS",
          href: "/self-hosting/configuration/ai-gateway#public-url",
        },
      ],
    },
    {
      title: "Connect providers and hand out keys",
      body: "Add provider accounts and create gateway keys.",
      links: [
        {
          label: "Admin setup",
          href: "/docs/gateway/get-started/admin-setup",
        },
      ],
    },
  ],
};

export const steps = {
  connect: {
    title: "Connect your providers",
    body: "Add your own provider accounts. You keep your contracts and pricing, with no markup.",
    href: "/docs/gateway/features/models",
  },
  keys: {
    title: "Create gateway keys",
    body: "Users create their own keys, without waiting on an admin. Each key gets its own models and budget, and you can revoke it anytime.",
    href: "/docs/gateway/features/api-keys",
  },
  url: {
    title: "Change one URL",
    body: "Point your apps and coding agents at the gateway. Nothing else changes, and every call is traced in Langfuse.",
    href: "/docs/gateway/get-started/first-request",
  },
};
