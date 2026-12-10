import type { FAQItem } from "@/components/shared/FAQAccordion";

export const indiaReasons = [
  {
    title: "Data stays in India",
    body: "Hosted on AWS and ClickHouse Cloud in Mumbai (ap-south-1), so traces, prompts, datasets, and scores remain in-region.",
  },
  {
    title: "Launching in early 2027",
    body: "Join the waitlist for launch updates, early onboarding, and priority migration support when the Mumbai region opens.",
  },
  {
    title: "Full platform parity",
    body: "Observability, evaluations, prompt and skill management, metrics, and the AI Gateway in one open-source platform.",
  },
  {
    title: "Start today, switch at launch",
    body: "Self-host MIT-licensed Langfuse in AWS Mumbai now, or start on existing Langfuse Cloud regions and migrate when Mumbai opens.",
  },
] as const;

export const indiaLaunchSpecs = [
  { k: "Region", v: "AWS ap-south-1 (Mumbai)" },
  { k: "Database", v: "ClickHouse Cloud (Mumbai)" },
  { k: "Data residency", v: "Stays in India" },
  { k: "Target launch", v: "Early 2027" },
] as const;

export const indiaFeaturedStory = {
  company: "Merck",
  href: "/users/merckgroup",
  quote:
    "Generative AI will only earn enterprise trust when we can see what's happening under the hood. Langfuse enables us to track every prompt, response, cost, and latency in real time, turning black-box models into auditable, optimizable assets.",
  author: "Walid Mehanna",
  role: "Chief Data & AI Officer at Merck",
  stats: [
    {
      value: "200+",
      label: "users, engineers, PMs and domain experts",
    },
    { value: "80+", label: "use cases built on Langfuse" },
    { value: "1", label: "central platform team" },
  ],
} as const;

export const indiaStoryCards = [
  {
    company: "Canva",
    route: "/users/canva",
    category: "AI support",
    description:
      "How Canva built an agentic support experience powered by Langfuse observability.",
  },
  {
    company: "SumUp",
    route: "/users/sumup",
    category: "Payments",
    description:
      "How SumUp runs AI-powered support for 4 million merchants across 35+ markets.",
  },
  {
    company: "Trade Republic",
    route: "/users/trade-republic",
    category: "Self-hosted",
    description:
      "How a European neobroker runs self-hosted Langfuse in production.",
  },
] as const;

export const indiaTrustPoints = [
  {
    title: "Hosted in Mumbai (ap-south-1)",
    body: "Langfuse Cloud India runs on AWS and ClickHouse Cloud in Mumbai so traces, prompts, datasets, and scores stay within India.",
    href: "/security/data-regions#langfuse-cloud-regions",
  },
  {
    title: "Never in the inference path",
    body: "Langfuse SDKs export traces asynchronously in the background without proxying or adding latency to your model calls.",
    href: "/docs/observability/features/queuing-batching",
  },
  {
    title: "Client-side data masking",
    body: "Redact PII, financial details, or sensitive user fields in the SDK before trace payloads leave your application.",
    href: "/docs/observability/features/masking",
  },
  {
    title: "Enterprise security and access controls",
    body: "SOC 2 Type II and ISO 27001 certified, with SSO, role-based access control, GDPR & DPA support, and audit logs.",
    href: "/security",
  },
  {
    title: "Self-host in AWS Mumbai today",
    body: "Need Indian data residency ahead of early 2027? Deploy MIT-licensed Langfuse in your own ap-south-1 VPC with Terraform or Helm.",
    href: "/self-hosting/deployment/aws",
  },
] as const;

export const indiaDeploymentModes = [
  {
    id: "cloud-india" as const,
    label: "Cloud India (Early 2027)",
    title: "Managed Langfuse Cloud on AWS and ClickHouse Cloud in Mumbai.",
    href: "/security/data-regions#langfuse-cloud-regions",
    flow: ["Your app", "OTel SDK", "Langfuse Cloud (Mumbai)"],
    specs: [
      { k: "Region", v: "AWS ap-south-1 (Mumbai)" },
      { k: "Analytics store", v: "ClickHouse Cloud (Mumbai)" },
      { k: "Data residency", v: "Stays in India" },
      { k: "Availability", v: "Early 2027" },
    ],
  },
  {
    id: "self-host-mumbai" as const,
    label: "Self-host in Mumbai",
    title: "Deploy Langfuse in your own AWS ap-south-1 VPC today.",
    href: "/self-hosting/deployment/aws",
    flow: ["Your app", "OTel SDK", "Langfuse (your AWS VPC)"],
    specs: [
      { k: "Infra", v: "AWS Terraform, Kubernetes, Docker" },
      { k: "Storage", v: "ClickHouse, Postgres, S3" },
      { k: "Data residency", v: "100% in your account" },
      { k: "License", v: "MIT core + Enterprise" },
    ],
  },
  {
    id: "cloud-now" as const,
    label: "Cloud EU, US, or JP now",
    title:
      "Start on an existing Cloud region today and migrate to a new India account at launch.",
    href: "/security/data-regions#langfuse-cloud-regions",
    flow: ["Your app", "OTel SDK", "Langfuse Cloud"],
    specs: [
      { k: "Availability", v: "Start immediately" },
      { k: "Free tier", v: "50k observations/month" },
      { k: "Migration", v: "New account + data migration cookbook" },
      { k: "Certifications", v: "SOC 2 Type II, ISO 27001" },
    ],
  },
] as const;

export const indiaCapabilityColumns = [
  {
    title: "Observability & gateway",
    summary:
      "Trace every model call, tool invocation, and multi-step agent run in one place.",
    items: [
      {
        title: "LLM and agent tracing",
        body: "Capture nested traces, agent graphs, sessions, and user feedback across Python, TypeScript, and OpenTelemetry.",
        href: "/docs/observability/overview",
      },
      {
        title: "Token, latency, and cost tracking",
        body: "Track usage and cost across OpenAI, Anthropic, Google Gemini, AWS Bedrock, Sarvam AI, and self-hosted models.",
        href: "/docs/observability/features/token-and-cost-tracking",
      },
      {
        title: "AI Gateway",
        body: "Route OpenAI and Anthropic calls through Langfuse with central provider keys, access controls, and automatic tracing.",
        href: "/docs/gateway/overview",
      },
      {
        title: "OpenTelemetry native",
        body: "Ingest OTLP traces from LangGraph, CrewAI, Pydantic AI, Vercel AI SDK, Google ADK, or your existing collector.",
        href: "/integrations/native/opentelemetry",
      },
    ],
  },
  {
    title: "Evaluations & prompts",
    summary:
      "Test before release, monitor live traffic, and version prompts safely.",
    items: [
      {
        title: "Offline experiments and CI gates",
        body: "Build datasets from production traces, compare prompt and model variants against baselines, and block regressions in CI.",
        href: "/docs/evaluation/get-started/offline",
      },
      {
        title: "Online LLM-as-a-Judge & code evals",
        body: "Score production traffic continuously with managed evaluators, custom Python or TypeScript evaluators, and threshold alerts.",
        href: "/docs/evaluation/get-started/online",
      },
      {
        title: "Prompt and skill management",
        body: "Version prompts and agent skills with staging and production labels, low-latency SDK caching, and instant rollback.",
        href: "/docs/prompt-and-skill-management/overview",
      },
      {
        title: "Human annotation queues",
        body: "Route edge cases to domain experts, capture corrected outputs, and measure agreement between human labels and LLM judges.",
        href: "/docs/evaluation/evaluation-methods/annotation-queues",
      },
    ],
  },
  {
    title: "Starting now & migrating",
    summary:
      "Instrument today and move cleanly into Mumbai when Langfuse Cloud India opens.",
    items: [
      {
        title: "Self-host in AWS Mumbai now",
        body: "Deploy open-source Langfuse in ap-south-1 today with Terraform or Kubernetes Helm if you require Indian residency before early 2027.",
        href: "/self-hosting/deployment/aws",
      },
      {
        title: "Migrate to Mumbai at launch",
        body: "Langfuse Cloud regions have separate accounts. When Mumbai opens, create a new account and project in the India region, transfer existing data with the data migration cookbook, and update LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY, and LANGFUSE_BASE_URL in your app.",
        href: "/security/data-regions#langfuse-cloud-regions",
        links: [
          {
            href: "/security/data-regions#langfuse-cloud-regions",
            label: "Data regions",
          },
          {
            href: "/guides/cookbook/example_data_migration",
            label: "Data migration cookbook",
          },
        ],
      },
      {
        title: "Scheduled blob storage exports",
        body: "Schedule continuous Parquet or JSON exports of observations and scores to your own S3, GCS, or Azure bucket for archiving or external analytics.",
        href: "/docs/api-and-data-platform/features/export-to-blob-storage",
      },
      {
        title: "Set up with your coding agent",
        body: "Install the Langfuse Agent Skill so Claude Code, Cursor, or Codex instruments tracing, evals, and prompts following best practices.",
        href: "/docs/api-and-data-platform/features/agent-skill",
      },
    ],
  },
] as const;

export const indiaTeamTopics = [
  {
    title: "Early 2027 rollout planning",
    body: "Align your Mumbai (ap-south-1) onboarding timeline, volume requirements, and migration schedule.",
  },
  {
    title: "Data residency and security reviews",
    body: "Review AWS and ClickHouse Cloud Mumbai hosting, DPA, SOC 2 Type II, and ISO 27001 controls with your security team.",
  },
  {
    title: "Self-hosting in AWS Mumbai today",
    body: "Get architecture guidance for running MIT-licensed or Enterprise Langfuse in your own ap-south-1 VPC now.",
  },
  {
    title: "Enterprise licensing and support",
    body: "Discuss annual volume pricing, SSO and SCIM, RBAC, audit logs, and dedicated onboarding.",
  },
] as const;

export const indiaFaqs: FAQItem[] = [
  {
    question: "When does Langfuse Cloud India launch?",
    answer:
      "Langfuse Cloud India is scheduled to launch in early 2027 on AWS and ClickHouse Cloud in Mumbai (ap-south-1). See [Data regions](/security/data-regions#langfuse-cloud-regions), or register for the waitlist at the top of this page to receive launch updates and early onboarding access.",
  },
  {
    question: "Where is customer data stored in Langfuse Cloud India?",
    answer:
      "All customer data, including traces, observations, prompts, datasets, and evaluation scores, is stored and processed on AWS and ClickHouse Cloud in Mumbai (ap-south-1), so customer data stays in India. See [Data regions](/security/data-regions#langfuse-cloud-regions).",
  },
  {
    question: "Which Langfuse features will be available in the India region?",
    answer:
      "Langfuse Cloud India launches with full platform parity: LLM and agent [observability](/docs/observability/overview), [evaluations](/docs/evaluation/overview), [prompt and skill management](/docs/prompt-and-skill-management/overview), [custom dashboards](/docs/metrics/features/custom-dashboards), and the [Langfuse AI Gateway](/docs/gateway/overview).",
  },
  {
    question: "Can we keep data in India before the early 2027 cloud launch?",
    answer:
      "Yes. Langfuse is open source (MIT) and you can self-host it in your own AWS Mumbai (ap-south-1) VPC today using our [AWS Terraform guide](/self-hosting/deployment/aws) or [Kubernetes Helm chart](/self-hosting/deployment/kubernetes-helm). When Langfuse Cloud India launches, you can stay self-hosted or create an account in the India region and migrate with the [data migration cookbook](/guides/cookbook/example_data_migration).",
  },
  {
    question:
      "Can we start on another Langfuse Cloud region now and migrate to India later?",
    answer:
      "Yes. You can start building on our EU, US, or Japan regions today. Because [Langfuse Cloud regions](/security/data-regions#langfuse-cloud-regions) have separate accounts and isolated data, switching to Mumbai requires creating a new account and project in the India region, transferring traces, prompts, and datasets with the [data migration cookbook](/guides/cookbook/example_data_migration), and updating **LANGFUSE_PUBLIC_KEY**, **LANGFUSE_SECRET_KEY**, and **LANGFUSE_BASE_URL** in your application.",
  },
  {
    question: "How does Langfuse handle security and compliance?",
    answer:
      "Langfuse is SOC 2 Type II and ISO 27001 certified and supports GDPR & DPA workflows, client-side [data masking](/docs/observability/features/masking), SSO, [role-based access control](/docs/administration/rbac), and [audit logs](/docs/administration/audit-logs). Review full details in our [Security documentation](/security) or talk to our India team.",
  },
];
