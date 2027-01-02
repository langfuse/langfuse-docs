// @ts-check

const CATEGORIES = {
  OBSERVABILITY: {
    label: "Observability",
  },
  EVALUATION: {
    label: "Evaluation",
  },
  PROMPTS: {
    label: "Prompts",
  },
  SDK: {
    label: "SDK",
  },
  PLATFORM: {
    label: "Platform",
  },
  API: {
    label: "API",
  },
};

/** @type {import("../components/Glossary").GlossaryTerm[]} */
const TERMS = [
  {
    term: "AI Engineering Loop",
    id: "ai-engineering-loop",
    definition:
      "A lifecycle for continuously improving AI-powered systems by connecting production visibility with development workflows. It moves from tracing and monitoring real behavior to building datasets, running experiments, and evaluating changes before the cycle starts again.",
    link: "/academy/ai-engineering-loop",
    categories: ["OBSERVABILITY", "EVALUATION"],
    relatedTerms: ["Trace", "LLM-as-a-Judge", "Dataset", "Evaluator"],
  },
  {
    term: "Agent",
    id: "agent",
    definition:
      "An observation type that represents an AI agent workflow, including multi-step reasoning processes, tool orchestration, and autonomous decision-making. Used to track agent behavior and interactions.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Tool", "Agent Graph", "Span"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Agent Graph",
    id: "agent-graph",
    definition:
      "A visual representation of complex AI agent workflows in Langfuse. Agent graphs help you understand and debug multi-step reasoning processes and agent interactions by displaying the flow of observations within a trace.",
    link: "/docs/observability/features/agent-graphs",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "Observation", "Agent", "Span"],
  },
  {
    term: "Agentic Access",
    id: "agentic-access",
    definition:
      "Ways for AI agents to work with Langfuse data and workflows programmatically, via the Langfuse Agent Skill, CLI, or MCP server, across observability, evaluation, and prompt management.",
    link: "/docs/observability/features/agentic-access",
    categories: ["PLATFORM"],
    relatedTerms: ["MCP Server", "Public API", "SDK", "Langfuse CLI"],
  },
  {
    term: "Alert",
    id: "alert",
    definition:
      "A threshold-based notification on a metric such as cost, latency, or an evaluator score. When the threshold is breached, Langfuse notifies a Slack channel, triggers a GitHub Action, or calls a webhook through an automation.",
    link: "/docs/observability/features/alerts",
    categories: ["OBSERVABILITY", "PLATFORM"],
    relatedTerms: ["Evaluator", "Score", "Evaluating Production Traffic"],
  },
  {
    term: "Backfill",
    id: "backfill",
    definition:
      "Running an evaluator on recent historical observations when you attach it to a rule, so evaluating production traffic starts with scores for data that arrived before the rule was enabled.",
    link: "/docs/evaluation/get-started/evaluate-production-traffic#backfill-evaluator-scores",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Evaluating Production Traffic",
      "Rule",
      "Evaluator",
      "Batch Evaluation",
    ],
  },
  {
    term: "Batch Evaluation",
    id: "batch-evaluation",
    definition:
      "Scoring a selected set of historical observations after they have been ingested. Useful for testing a new or updated evaluator against existing production data.",
    link: "/docs/evaluation/get-started/evaluate-production-traffic#batch-evaluation",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Evaluating Production Traffic",
      "Backfill",
      "Evaluator",
      "Observation",
    ],
  },
  {
    term: "Code Evaluator",
    id: "code-evaluator",
    definition:
      "An evaluator that runs Python or TypeScript code in Langfuse to score observations and experiments deterministically, without calling an LLM.",
    link: "/docs/evaluation/evaluation-methods/code-evaluators",
    categories: ["EVALUATION"],
    relatedTerms: ["Evaluator", "LLM-as-a-Judge", "Score", "Rule"],
  },
  {
    term: "Decision Model Evaluator",
    id: "decision-model-evaluator",
    definition:
      "An evaluator that uses a decision model, such as TypeSafe Jev, an OpenAI decision model, or another System One-compatible model, to answer typed questions about each observation instead of generating free-form text. Each Choice, Score, or Yes / no question writes one score.",
    link: "/docs/evaluation/evaluation-methods/decision-models",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Evaluator",
      "LLM-as-a-Judge",
      "Code Evaluator",
      "LLM Connection",
    ],
    synonyms: ["Jev as a Judge", "Decision model"],
  },
  {
    term: "Annotation Queue",
    id: "annotation-queue",
    definition:
      "A manual evaluation method that allows domain experts to review and add scores and comments to traces, observations, or sessions. Useful for building ground truth, systematic labeling, and team collaboration.",
    link: "/docs/evaluation/evaluation-methods/annotation-queues",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Score",
      "Trace",
      "Session",
      "Evaluating Production Traffic",
    ],
  },
  {
    term: "Baseline",
    id: "baseline",
    definition:
      "The reviewed experiment run that candidate runs are compared against. The experiment comparison view shows score changes relative to the baseline and lets you filter items to find regressions.",
    link: "/docs/evaluation/experiments/compare-experiments",
    categories: ["EVALUATION"],
    relatedTerms: ["Dataset Experiment", "Dataset", "Score"],
    synonyms: ["Baseline run"],
  },
  {
    term: "Billable Unit",
    id: "billable-unit",
    definition:
      "A measure of Langfuse Cloud usage. Each trace, observation, score, and facet result counts as one unit.",
    link: "/docs/administration/billable-units",
    categories: ["PLATFORM"],
    relatedTerms: ["Trace", "Observation", "Score"],
  },
  {
    term: "API Key",
    id: "api-key",
    definition:
      "Credentials used to authenticate with the Langfuse API, SDKs, and MCP server. API keys consist of a public key and secret key and are managed in organization settings. A key is either a user API key or a service account API key (project or organization), can be limited to permissions such as Developer, Viewer, Application, or Scores ingestion, and can have an expiration date.",
    link: "/docs/administration/rbac#api-keys",
    categories: ["PLATFORM", "API"],
    relatedTerms: [
      "Project",
      "User API Key",
      "Organization API Key",
      "Public API",
      "SDK",
    ],
    synonyms: ["Service account API key", "Project API key"],
  },
  {
    term: "Organization API Key",
    id: "organization-api-key",
    definition:
      "An API key scoped to a whole organization instead of a single project. Used with the Organization Management API and SCIM to administer projects, members, and organization-level LLM connections.",
    link: "/docs/administration/scim-and-org-api",
    categories: ["PLATFORM", "API"],
    relatedTerms: ["API Key", "Organization", "RBAC", "LLM Connection"],
    synonyms: ["Organization-scoped API key"],
  },
  {
    term: "User API Key",
    id: "user-api-key",
    definition:
      "A Langfuse API key that acts with the permissions of the user who created it, in every project that user can access. Any organization member can create one, and it is revoked when the user leaves the organization. Not to be confused with an AI Gateway user key.",
    link: "/docs/administration/rbac#api-keys",
    categories: ["PLATFORM", "API"],
    relatedTerms: ["API Key", "Organization API Key", "RBAC", "Gateway Key"],
  },
  {
    term: "Group",
    id: "group",
    definition:
      "A set of organization members that share roles. Every member of a group gets the organization role and the project roles the group grants. Groups can be synced from an identity provider via SCIM and can be targeted by AI Gateway model access policies.",
    link: "/docs/administration/rbac#groups",
    categories: ["PLATFORM"],
    relatedTerms: ["RBAC", "Organization", "Project", "Model Access Policy"],
    synonyms: ["SCIM group"],
  },
  {
    term: "Blob Storage Export",
    id: "blob-storage-export",
    definition:
      "A scheduled export of observations and scores to Amazon S3, Google Cloud Storage, or Azure Blob Storage. Field groups control which columns each export file includes, for example score metadata or score provenance.",
    link: "/docs/api-and-data-platform/features/export-to-blob-storage",
    categories: ["API", "PLATFORM"],
    relatedTerms: ["Observation", "Score", "Public API"],
    synonyms: ["Blob storage integration"],
  },
  {
    term: "Chain",
    id: "chain",
    definition:
      "An observation type that represents a link between different application steps, such as passing context from a retriever to an LLM call.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Span", "Retriever", "Generation"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Chat Prompt",
    id: "chat-prompt",
    definition:
      "A prompt type that consists of an array of messages with specific roles (system, user, assistant). Useful for managing complete conversation structures and chat history.",
    link: "/docs/prompt-and-skill-management/concepts#text-vs-chat-prompts",
    categories: ["PROMPTS"],
    relatedTerms: ["Text Prompt", "Prompt Management", "Prompt Variables"],
    synonyms: ["Message Prompt"],
  },
  {
    term: "Custom Dashboards",
    id: "custom-dashboards",
    definition:
      "Flexible, self-service analytics dashboards that allow you to visualize and monitor metrics from your LLM application. Dashboards support multiple chart types, filtering, and multi-level aggregations.",
    link: "/docs/metrics/features/custom-dashboards",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Score", "Token", "Pulse"],
  },
  {
    term: "Remote Experiment",
    id: "remote-experiment",
    definition:
      "A webhook-based trigger that allows running SDK experiments from the Langfuse UI. Configure a webhook URL and default config, then trigger experiments that fetch the dataset, run your application, and ingest scores back into Langfuse.",
    link: "/docs/evaluation/experiments/experiments-via-sdk#optional-trigger-sdk-experiment-from-ui",
    categories: ["EVALUATION"],
    relatedTerms: ["Dataset", "Dataset Experiment", "Score"],
  },
  {
    term: "Dataset",
    id: "dataset",
    definition:
      "A collection of test cases (dataset items) used to test and benchmark LLM applications. Datasets contain inputs and optionally expected outputs for systematic testing.",
    link: "/docs/evaluation/experiments/datasets",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Dataset Item",
      "Dataset Experiment",
      "Evaluating Experiments",
    ],
  },
  {
    term: "Dataset Item",
    id: "dataset-item",
    definition:
      "An individual test case within a dataset. Each item contains an input (the scenario to test) and optionally an expected output.",
    link: "/docs/evaluation/experiments/data-model#datasetitem-object",
    categories: ["EVALUATION"],
    relatedTerms: ["Dataset", "Dataset Experiment", "Task"],
  },
  {
    term: "Dataset Experiment",
    id: "dataset-experiment",
    definition:
      "Also known as a Dataset Run. The execution of a dataset through your LLM application, producing outputs that can be evaluated. Links dataset items to their corresponding traces.",
    link: "/docs/evaluation/experiments/data-model#datasetrun-experiment-run",
    categories: ["EVALUATION"],
    relatedTerms: ["Dataset", "Dataset Item", "Task", "Score"],
    synonyms: ["Dataset Run", "Experiment Run"],
  },
  {
    term: "Embedding",
    id: "embedding",
    definition:
      "An observation type that represents a call to an LLM to generate embeddings. Can include model information, token usage, and costs.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Generation", "Retriever", "Token"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Environment",
    id: "environment",
    definition:
      "A way to organize traces, observations, and scores from different deployment contexts (e.g., production, staging, development). Helps keep data separate while using the same project.",
    link: "/docs/observability/features/environments",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Project", "Trace", "Tags"],
  },
  {
    term: "Evaluating Experiments",
    id: "evaluating-experiments",
    definition:
      "Testing your application against a fixed dataset before deployment (also called offline evaluation). Used to validate changes and catch regressions during development.",
    link: "/docs/evaluation/get-started/evaluate-experiments",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Dataset",
      "Evaluating Production Traffic",
      "Score",
      "Dataset Experiment",
      "Offline Evaluation",
    ],
    synonyms: ["Offline Evaluation"],
  },
  {
    term: "Evaluating Production Traffic",
    id: "evaluating-production-traffic",
    definition:
      "Scoring production traces continuously to catch issues in real traffic (also called online evaluation). Helps identify edge cases and monitor application quality in production.",
    link: "/docs/evaluation/get-started/evaluate-production-traffic",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Trace",
      "Score",
      "Evaluating Experiments",
      "LLM-as-a-Judge",
      "Online Evaluation",
    ],
    synonyms: ["Online Evaluation"],
  },
  {
    term: "Evaluation Method",
    id: "evaluation-method",
    definition:
      "A function that scores traces, observations, sessions, or dataset runs. Methods include LLM-as-a-Judge for subjective assessments, Annotation Queues for human review, Scores via UI for spot checks, and Scores via API/SDK for programmatic evaluation.",
    link: "/docs/evaluation/core-concepts#evaluation-methods",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Score",
      "LLM-as-a-Judge",
      "Annotation Queue",
      "Dataset Experiment",
    ],
  },
  {
    term: "Evaluator",
    id: "evaluator",
    definition:
      "An observation type that represents functions assessing the relevance, correctness, or helpfulness of LLM outputs. Also refers to the function that scores experiment results.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: [
      "Score",
      "LLM-as-a-Judge",
      "Observation",
      "Evaluation Method",
    ],
    synonyms: ["Scorer", "Grader", "Judge"],
  },
  {
    term: "Event",
    id: "event",
    definition:
      "A basic observation type used to track discrete events in a trace. Events are the building blocks of tracing.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Span", "Trace"],
    synonyms: ["Observation Type"],
  },
  {
    term: "FIPS Mode",
    id: "fips-mode",
    definition:
      "A setting for Self-Hosted Government deployments (`LANGFUSE_REQUIRE_FIPS=true`) that runs Langfuse's cryptography on FIPS 140-3 validated modules and refuses to start if the environment does not meet the requirements.",
    link: "/self-hosting/configuration/fips-mode",
    categories: ["PLATFORM"],
    relatedTerms: ["Organization"],
  },
  {
    term: "Filter Search Bar",
    id: "filter-search-bar",
    definition:
      "A single-line query bar for filtering and searching the Observations and Traces tables by typing field:value expressions instead of assembling filters in the sidebar. Supports operators, wildcards, negation, and an Ask AI button that drafts filters from a plain-language description.",
    link: "/docs/observability/features/filter-search-bar",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "Observation", "Tags", "Environment"],
  },
  {
    term: "Flush",
    id: "flush",
    definition:
      "The process of sending buffered trace data to the Langfuse server. Important for short-lived applications to ensure no data is lost when the process terminates.",
    link: "/docs/observability/sdk/instrumentation#client-lifecycle--flushing",
    categories: ["SDK"],
    relatedTerms: ["SDK", "Trace", "Instrumentation"],
  },
  {
    term: "Generation",
    id: "generation",
    definition:
      "An observation type that logs outputs from AI models including prompts, completions, token usage, and costs. The most common observation type for LLM calls.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Token", "Span"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Guardrail",
    id: "guardrail",
    definition:
      "An observation type that represents a component protecting against malicious content, jailbreaks, or other security risks.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Trace", "Agent", "Gateway Guardrail"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Instance Switcher",
    id: "instance-switcher",
    definition:
      "A self-hosted Enterprise Edition feature that lists your Langfuse deployments (e.g. development, staging, production) in the sidebar user menu so you can switch between them without keeping URLs elsewhere. Mirrors the region switcher on Langfuse Cloud.",
    link: "/self-hosting/administration/ui-customization#instance-switcher",
    categories: ["PLATFORM"],
    relatedTerms: ["Organization", "Project"],
  },
  {
    term: "Instrumentation",
    id: "instrumentation",
    definition:
      "The process of adding code to record application behavior. Langfuse provides context managers, observe wrappers, and manual observation methods for instrumenting your application.",
    link: "/docs/observability/sdk/instrumentation",
    categories: ["SDK", "OBSERVABILITY"],
    relatedTerms: ["SDK", "Trace", "Observation", "Flush"],
  },
  {
    term: "Langfuse CLI",
    id: "langfuse-cli",
    definition:
      "A command-line tool that wraps the Langfuse Public API, letting you manage prompts, evaluators, datasets, and other resources from the terminal or from AI coding agents. Supports pinning or auto-detecting a server's API version, so it works against self-hosted deployments running older releases.",
    link: "/docs/api-and-data-platform/features/cli",
    categories: ["API", "PLATFORM"],
    relatedTerms: ["Public API", "MCP Server", "Agentic Access", "SDK"],
  },
  {
    term: "LLM Connection",
    id: "llm-connection",
    definition:
      "An API key configuration that allows Langfuse to call LLM models in the Playground, in experiments, and for LLM-as-a-Judge and decision model evaluators. Connections can be configured per project or once per organization and shared with all its projects; a project connection with the same name takes precedence.",
    link: "/docs/administration/llm-connection",
    categories: ["PLATFORM"],
    relatedTerms: ["Playground", "LLM-as-a-Judge", "Decision Model Evaluator"],
  },
  {
    term: "Halo",
    id: "langfuse-assistant",
    definition:
      "The Langfuse assistant for exploring project data and Langfuse workflows in plain language. It queries traces, observations, sessions, and metrics through the Langfuse MCP server, searches documentation, and proposes navigation actions that you confirm.",
    link: "/docs/api-and-data-platform/features/halo",
    categories: ["PLATFORM"],
    relatedTerms: ["MCP Server", "Trace", "Observation", "Session"],
  },
  {
    term: "LLM-as-a-Judge",
    id: "llm-as-a-judge",
    definition:
      "An evaluation method that uses an LLM to score the output of your application based on custom criteria. Provides scalable, repeatable evaluations with chain-of-thought reasoning.",
    link: "/docs/evaluation/evaluation-methods/llm-as-a-judge",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Score",
      "Evaluator",
      "Evaluating Production Traffic",
      "Evaluating Experiments",
    ],
  },
  {
    term: "Log View",
    id: "log-view",
    definition:
      "Shows all observations concatenated. Great for quickly scanning through them.",
    link: "/docs/observability/overview",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Agent Graph"],
  },
  {
    term: "MCP Server",
    id: "mcp-server",
    definition:
      "A Model Context Protocol server that enables AI-powered tools to interact with Langfuse data. Used for advanced integrations and AI-assisted workflows.",
    link: "/docs/api-and-data-platform/features/mcp-server",
    categories: ["PLATFORM"],
    relatedTerms: ["Public API", "SDK", "Langfuse CLI"],
  },
  {
    term: "Metrics API",
    id: "metrics-api",
    definition:
      "An API endpoint for retrieving customized analytics from Langfuse data. Allows specifying dimensions, metrics, filters, and time granularity to build custom reports and dashboards for LLM applications.",
    link: "/docs/metrics/features/metrics-api",
    categories: ["API"],
    relatedTerms: ["Custom Dashboards", "Public API", "Token"],
  },
  {
    term: "Model Definition",
    id: "model-definition",
    definition:
      "A configuration that stores pricing information for an LLM model. Model definitions specify the cost per input and output token, enabling Langfuse to automatically calculate the price of generations based on token usage.",
    link: "/docs/observability/features/token-and-cost-tracking",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Token", "Generation", "Custom Dashboards"],
  },
  {
    term: "Observation",
    id: "observation",
    definition:
      "An individual step within a trace. Observations can be of different types (span, generation, event, tool, etc.) and can be nested to represent hierarchical workflows. Langfuse calls OpenTelemetry spans observations.",
    link: "/docs/observability/data-model",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "Span", "Generation", "Event"],
  },
  {
    term: "Offline Evaluation",
    id: "offline-evaluation",
    definition:
      "Common industry term for testing an application against a fixed dataset before deployment. In Langfuse, this is called Evaluating Experiments.",
    link: "/docs/evaluation/get-started/evaluate-experiments",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Evaluating Experiments",
      "Dataset",
      "Dataset Experiment",
      "Score",
    ],
  },
  {
    term: "Online Evaluation",
    id: "online-evaluation",
    definition:
      "Common industry term for scoring traces in production to catch issues in real traffic. In Langfuse, this is called Evaluating Production Traffic.",
    link: "/docs/evaluation/get-started/evaluate-production-traffic",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Evaluating Production Traffic",
      "Trace",
      "Rule",
      "LLM-as-a-Judge",
    ],
  },
  {
    term: "OpenTelemetry",
    id: "opentelemetry",
    definition:
      "An open standard for collecting telemetry data from applications. Langfuse is built on OpenTelemetry, enabling interoperability and reducing vendor lock-in.",
    link: "/integrations/native/opentelemetry",
    categories: ["OBSERVABILITY", "SDK"],
    relatedTerms: ["Trace", "Span", "Instrumentation"],
    synonyms: ["OTel"],
  },
  {
    term: "Organization",
    id: "organization",
    definition:
      "A top-level entity in Langfuse that contains projects. Organizations manage billing, team members, and SSO configuration.",
    link: "/docs/administration/rbac",
    categories: ["PLATFORM"],
    relatedTerms: ["Project", "RBAC"],
  },
  {
    term: "Playground",
    id: "playground",
    definition:
      "The LLM Playground where you can test, iterate, and compare different prompts and models directly in Langfuse without writing code.",
    link: "/docs/prompt-management/features/playground",
    categories: ["PROMPTS"],
    relatedTerms: ["Chat Prompt", "Text Prompt", "LLM Connection"],
  },
  {
    term: "Project",
    id: "project",
    definition:
      "A container that groups all Langfuse data within an organization. Projects enable fine-grained role-based access control and separate data for different applications.",
    link: "/docs/administration/rbac",
    categories: ["PLATFORM"],
    relatedTerms: ["Organization", "RBAC", "API Key", "Environment"],
  },
  {
    term: "Prompt Management",
    id: "prompt-management",
    definition:
      "A systematic approach to storing, versioning, and retrieving prompts for LLM applications. Decouples prompt updates from code deployment.",
    link: "/docs/prompt-management/overview",
    categories: ["PROMPTS"],
    relatedTerms: [
      "Chat Prompt",
      "Text Prompt",
      "Prompt Variables",
      "Playground",
    ],
  },
  {
    term: "Prompt Label",
    id: "prompt-label",
    definition:
      "A label that can be assigned to a prompt version. Used to mark prompt versions as production or staging to fetch them via the SDK or API.",
    link: "/docs/prompt-management/features/prompt-version-control",
    categories: ["PROMPTS"],
    relatedTerms: ["Prompt Management", "Protected Prompt Label"],
  },
  {
    term: "Protected Prompt Label",
    id: "protected-prompt-label",
    definition:
      "Restricts the ability to modify certain prompt labels (e.g. production) from being added to new prompt versions to admins and owners. This prevents accidental or unauthorized changes to production prompts.",
    link: "/docs/prompt-management/features/prompt-version-control",
    categories: ["PROMPTS"],
    relatedTerms: ["Prompt Management", "Environment"],
  },
  {
    term: "Public API",
    id: "public-api",
    definition:
      "The REST API that provides access to all Langfuse data and features. Used for custom integrations, workflows, and programmatic access.",
    link: "/docs/api-and-data-platform/features/public-api",
    categories: ["API"],
    relatedTerms: ["SDK", "API Key", "MCP Server", "Langfuse CLI"],
  },
  {
    term: "Pulse",
    id: "pulse",
    definition:
      "A compact outlier-chart strip above the Observations table that surfaces count, cost, and latency spikes over time. Clicking or dragging a spike narrows the table to that time window.",
    link: "/docs/observability/features/pulse",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Custom Dashboards"],
  },
  {
    term: "RBAC",
    id: "rbac",
    definition:
      "Role-Based Access Control that manages permissions within Langfuse. Roles include Owner, Admin, Member, Viewer, and None, each with specific scopes.",
    link: "/docs/administration/rbac",
    categories: ["PLATFORM"],
    relatedTerms: ["Organization", "Project"],
    synonyms: ["Role-Based Access Control"],
  },
  {
    term: "Retriever",
    id: "retriever",
    definition:
      "An observation type that represents data retrieval steps, such as calls to vector stores or databases in RAG applications.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Chain", "Embedding"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Rule",
    id: "rule",
    definition:
      "A configuration that selects incoming observations using filters and a sampling rate, then triggers one or more evaluators to score them.",
    link: "/docs/evaluation/core-concepts#evaluators-and-rules",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Evaluator",
      "Observation",
      "Evaluating Production Traffic",
      "Score",
    ],
  },
  {
    term: "Score",
    id: "score",
    definition:
      "The output of an annotation or automated evaluation. Scores can be numeric, categorical, boolean, or text and are assigned to traces, observations, sessions, or dataset runs.",
    link: "/docs/evaluation/scores/data-model#scores",
    categories: ["EVALUATION"],
    relatedTerms: [
      "Score Config",
      "Evaluator",
      "LLM-as-a-Judge",
      "Annotation Queue",
    ],
  },
  {
    term: "Score Config",
    id: "score-config",
    definition:
      "A configuration defining how a score is calculated and interpreted. Includes data type, value constraints, and categories for standardized scoring.",
    link: "/docs/evaluation/scores/data-model#score-config",
    categories: ["EVALUATION"],
    relatedTerms: ["Score", "LLM-as-a-Judge"],
  },
  {
    term: "SDK",
    id: "sdk",
    definition:
      "Software Development Kit. Langfuse provides native SDKs for Python and JavaScript/TypeScript that handle tracing, prompt management, and API access.",
    link: "/docs/observability/sdk/overview",
    categories: ["SDK"],
    relatedTerms: ["Instrumentation", "Flush", "Public API"],
    synonyms: ["Software Development Kit"],
  },
  {
    term: "Session",
    id: "session",
    definition:
      "A way to group related traces that are part of the same user interaction. Commonly used for multi-turn conversations or chat threads.",
    link: "/docs/observability/features/sessions",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "User Tracking"],
  },
  {
    term: "Span",
    id: "span",
    definition:
      "An observation type that represents the duration of a unit of work in a trace. The default observation type for most operations. This is not a synonym for observation — OpenTelemetry spans become Langfuse observations of any type.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Trace", "Generation", "OpenTelemetry"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Tags",
    id: "tags",
    definition:
      "Flexible labels that categorize and filter traces and observations. Useful for organizing by feature, API endpoint, workflow, or other criteria.",
    link: "/docs/observability/features/tags",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "Environment"],
  },
  {
    term: "Task",
    id: "task",
    definition:
      "A function definition that processes dataset items during an experiment. The task represents the application code you want to test.",
    link: "/docs/evaluation/experiments/data-model#task",
    categories: ["EVALUATION"],
    relatedTerms: ["Dataset", "Dataset Item", "Dataset Experiment"],
  },
  {
    term: "Text Prompt",
    id: "text-prompt",
    definition:
      "A prompt type that consists of a single string. Ideal for simple use cases or when you only need a system message.",
    link: "/docs/prompt-and-skill-management/concepts#text-vs-chat-prompts",
    categories: ["PROMPTS"],
    relatedTerms: ["Chat Prompt", "Prompt Management", "Prompt Variables"],
    synonyms: ["String Prompt"],
  },
  {
    term: "Token",
    id: "token",
    definition:
      "The basic unit of text that LLMs process. Tokens can be words, parts of words, or characters depending on the model's tokenizer. Token counts determine API costs and context window limits. Langfuse tracks input and output tokens for cost monitoring and optimization.",
    link: "/docs/observability/features/token-and-cost-tracking",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Generation", "Custom Dashboards"],
  },
  {
    term: "Tool",
    id: "tool",
    definition:
      "An observation type that represents a tool call in your application, such as calling a weather API or executing a database query.",
    link: "/docs/observability/features/observation-types",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Agent", "Span", "Agent Graph"],
    synonyms: ["Observation Type"],
  },
  {
    term: "Trace",
    id: "trace",
    definition:
      "A single request or operation in your LLM application. Traces contain the overall input, output, and metadata, along with nested observations that capture each step.",
    link: "/docs/observability/data-model",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Observation", "Session", "Span", "Generation"],
  },
  {
    term: "Tracing",
    id: "tracing",
    definition:
      "The process of capturing structured logs of every request in your LLM application. Includes prompts, responses, token usage, latency, and any intermediate steps.",
    link: "/docs/observability/overview",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "Instrumentation", "SDK"],
  },
  {
    term: "User Tracking",
    id: "user-tracking",
    definition:
      "The ability to associate traces with users via a userId. Enables per-user analytics, cost tracking, and filtering.",
    link: "/docs/observability/features/users",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "Session"],
  },
  {
    term: "Prompt Variables",
    id: "prompt-variables",
    definition:
      "Placeholders in prompts that are dynamically filled at runtime. Allow creating reusable prompt templates with customizable content.",
    link: "/docs/prompt-management/features/variables",
    categories: ["PROMPTS"],
    relatedTerms: ["Prompt Management", "Chat Prompt", "Text Prompt"],
  },
  {
    term: "AI Gateway",
    id: "ai-gateway",
    definition:
      "A Langfuse service between your applications and model providers. Clients send OpenAI- or Anthropic-format requests with a gateway key; the gateway routes each request to a provider connection. When tracing is enabled, it records model calls as Langfuse generations, which can join an existing trace.",
    link: "/docs/gateway/overview",
    categories: ["PLATFORM", "OBSERVABILITY"],
    relatedTerms: [
      "Gateway Key",
      "Provider Connection",
      "Budget",
      "Gateway Guardrail",
    ],
    synonyms: ["Langfuse AI Gateway"],
  },
  {
    term: "Gateway Key",
    id: "gateway-key",
    definition:
      "An API key that authenticates a client to the AI Gateway. A user key belongs to one person and stops working when they lose gateway access; a service account key belongs to the organization and is meant for CI and shared services.",
    link: "/docs/gateway/features/api-keys#key-types",
    categories: ["PLATFORM"],
    relatedTerms: [
      "AI Gateway",
      "Provider Connection",
      "Budget",
      "API Key",
      "User API Key",
    ],
    synonyms: ["Gateway API key", "User key", "Service account key"],
  },
  {
    term: "Provider Connection",
    id: "provider-connection",
    definition:
      "A model provider credential (an API key, IAM role, Microsoft Entra ID identity, or Google Cloud service account key) stored once for the organization and used only by the AI Gateway. The connection name is the prefix of a gateway model ID, for example openai-prod:<model>.",
    link: "/docs/gateway/concepts#routing",
    categories: ["PLATFORM"],
    relatedTerms: ["AI Gateway", "Gateway Key", "LLM Connection"],
  },
  {
    term: "Budget",
    id: "budget",
    definition:
      "A USD spend limit on AI Gateway traffic for a gateway key, a user, an organization group, or the whole organization. Once a budget is reached, the gateway rejects new requests until the budget resets.",
    link: "/docs/gateway/features/budgets",
    categories: ["PLATFORM"],
    relatedTerms: ["AI Gateway", "Gateway Key"],
  },
  {
    term: "Gateway Guardrail",
    id: "gateway-guardrail",
    definition:
      "An AI Gateway rule that inspects model requests and responses with pattern rules, external providers, or decision models, and blocks, redacts, or logs matches such as PII, secrets, or prompt injection.",
    link: "/docs/gateway/features/guardrails",
    categories: ["PLATFORM"],
    relatedTerms: ["AI Gateway", "Guardrail", "Decision Model Evaluator"],
  },
  {
    term: "Topics",
    id: "topics",
    definition:
      "An observability feature that summarizes traces per facet, embeds the summaries, and groups similar traces into named topics. A live map follows a filtered set of traces over time; a snapshot analyzes one time window once.",
    link: "/docs/observability/features/topics",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Facet", "Trace", "Embedding"],
    synonyms: ["Live map", "Snapshot"],
  },
  {
    term: "Facet",
    id: "facet",
    definition:
      "A question Topics answers about each trace, such as Intent, Sentiment, Outcome, or Issues. Each facet produces its own set of topics.",
    link: "/docs/observability/features/topics#how-it-works",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Topics", "Custom Facet", "Trace"],
  },
  {
    term: "Skill",
    id: "skill",
    definition:
      "A versioned set of agent instructions stored in Langfuse: a SKILL.md file plus optional supporting files, following the open Agent Skills format. Like prompts, skills use versions and labels, but agents load their files on demand instead of on every run.",
    link: "/docs/skill-management/overview",
    categories: ["PROMPTS"],
    relatedTerms: ["Prompt Management", "Prompt Label", "Langfuse Agent Skill"],
    synonyms: ["Agent skill", "Skill management"],
  },
  {
    term: "Langfuse Agent Skill",
    id: "langfuse-agent-skill",
    definition:
      "The skill published by Langfuse that teaches AI coding agents how to use Langfuse for tracing, evaluation, and prompt management. Not to be confused with skills you store and version in Langfuse.",
    link: "/docs/api-and-data-platform/features/agent-skill",
    categories: ["PLATFORM"],
    relatedTerms: ["Agentic Access", "Skill", "Langfuse CLI", "MCP Server"],
  },
  {
    term: "langfuse-lite",
    id: "langfuse-lite",
    definition:
      "A local emulator of Langfuse for development and coding agent sandboxes. It runs as one process with one SQLite file, without an account or Docker, and works with the official Langfuse SDKs and OpenTelemetry.",
    link: "/docs/langfuse-lite",
    categories: ["PLATFORM", "SDK"],
    relatedTerms: ["SDK", "OpenTelemetry", "Tracing"],
  },
  {
    term: "Virtual Model",
    id: "virtual-model",
    definition:
      "An AI Gateway model ID (route:<slug>) that maps to multiple target models sharing an API format, with ordered fallbacks across steps, weighted load balancing within a step, and per-target overrides for parameters, headers, retries, and timeouts.",
    link: "/docs/gateway/features/virtual-models",
    categories: ["PLATFORM"],
    relatedTerms: ["AI Gateway", "Provider Connection", "Model Access Policy"],
  },
  {
    term: "Model Access Policy",
    id: "model-access-policy",
    definition:
      "An AI Gateway rule that controls which models people, groups, and gateway keys can call. The Default policy applies to everyone; matching custom policies replace it and are combined when several match.",
    link: "/docs/gateway/features/models#model-access-policies",
    categories: ["PLATFORM"],
    relatedTerms: ["AI Gateway", "Gateway Key", "Group", "Virtual Model"],
    synonyms: ["Access policy"],
  },
  {
    term: "MCP Gateway",
    id: "mcp-gateway",
    definition:
      "The part of the AI Gateway that sits between agents and MCP servers. Clients authenticate once with a gateway key while the gateway handles upstream authentication, bundles tools across servers into virtual MCP servers, enforces tool access policies and guardrails, and traces tool calls in Langfuse.",
    link: "/docs/gateway/features/mcp-gateway",
    categories: ["PLATFORM"],
    relatedTerms: [
      "AI Gateway",
      "Gateway Key",
      "Gateway Guardrail",
      "MCP Server",
    ],
    synonyms: ["Virtual MCP server"],
  },
  {
    term: "Messages",
    id: "messages",
    definition:
      "A processed object that groups a trace's LLM and tool calls and deduplicates repeated history into one sequence of system, user, assistant, and tool messages, split into threads for multi-threaded traces. Langfuse derives it from generation observations; it powers the Messages tab, trace evaluations, and Topics.",
    link: "/docs/observability/features/messages",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Trace", "Generation", "Trace Evaluation", "Topics"],
  },
  {
    term: "Trace Evaluation",
    id: "trace-evaluation",
    definition:
      "An evaluation with trace scope: a managed evaluator scores a whole request or agent run, using the trace's messages as input. Observation-scope evaluations score a single step instead.",
    link: "/docs/evaluation/core-concepts#rules",
    categories: ["EVALUATION"],
    relatedTerms: ["Evaluator", "Rule", "Messages", "LLM-as-a-Judge"],
    synonyms: ["Trace evaluator"],
  },
  {
    term: "Custom Facet",
    id: "custom-facet",
    definition:
      "A Topics facet you write yourself to ask your own question about each trace. Its output is a summary, or a summary and a label from a fixed list of categories you define.",
    link: "/docs/observability/features/topics#custom-facets",
    categories: ["OBSERVABILITY"],
    relatedTerms: ["Topics", "Facet"],
  },
];

module.exports = {
  CATEGORIES,
  TERMS,
};
