---
title: Langfuse Cloud India
description: Langfuse Cloud India launches in early 2027 on AWS and ClickHouse Cloud in Mumbai (ap-south-1) so customer data stays in India. Register for the waitlist.
---

# Langfuse Cloud, coming to India

LLM tracing, prompt management, evaluations, metrics, and the AI Gateway hosted on AWS and ClickHouse Cloud in Mumbai (`ap-south-1`). Customer data stays in India. Launching in early 2027.

[Register for waitlist](/india#waitlist), [Talk to our India team](/india#talk-to-india-team)

- **Data stays in India:** Hosted on AWS and ClickHouse Cloud in Mumbai (`ap-south-1`), so traces, prompts, datasets, and scores remain in-region.
- **Launching in early 2027:** Join the waitlist for launch updates, early onboarding, and priority migration support when the Mumbai region opens.
- **Full platform parity:** Observability, evaluations, prompt and skill management, metrics, and the AI Gateway in one open-source platform.
- **Start today, switch at launch:** Self-host MIT-licensed Langfuse in AWS Mumbai now, or start on existing Langfuse Cloud regions and migrate when Mumbai opens.

[ISO 27001](/security/iso27001), [SOC 2](/security/soc2), [GDPR](/security/gdpr), [Open source (MIT)](/handbook/chapters/open-source), [Data regions](/security/data-regions), [Security & compliance](/security)

## Register for the India waitlist [#waitlist]

Use the waitlist form on [langfuse.com/india](/india#waitlist) to receive early 2027 launch updates and onboarding access.

- Region: AWS `ap-south-1` (Mumbai)
- Database: ClickHouse Cloud (Mumbai)
- Data residency: Stays in India
- Target launch: Early 2027

## Trusted by enterprise AI teams

### [Merck](/users/merckgroup)

> “Generative AI will only earn enterprise trust when we can see what's happening under the hood. Langfuse enables us to track every prompt, response, cost, and latency in real time, turning black-box models into auditable, optimizable assets.”
>
> — Walid Mehanna, Chief Data & AI Officer at Merck

- **200+** users, engineers, PMs and domain experts
- **80+** use cases built on Langfuse
- **1** central platform team

### [How Canva built an agentic support experience powered by Langfuse observability](/users/canva)

Customer story: AI support. [Read story](/users/canva)

### [How SumUp runs AI-powered support for 4 million merchants across 35+ markets](/users/sumup)

Customer story: Payments. [Read story](/users/sumup)

### [How a European neobroker runs self-hosted Langfuse in production](/users/trade-republic)

Customer story: Self-hosted. [Read story](/users/trade-republic)

## Keep your AI telemetry inside India

1. **[Hosted in Mumbai (`ap-south-1`)](/security/data-regions).** Langfuse Cloud India runs on AWS and ClickHouse Cloud in Mumbai so traces, prompts, datasets, and scores stay within India.
2. **[Never in the inference path](/docs/observability/features/queuing-batching).** Langfuse SDKs export traces asynchronously in the background without proxying or adding latency to your model calls.
3. **[Client-side data masking](/docs/observability/features/masking).** Redact PII, financial details, or sensitive user fields in the SDK before trace payloads leave your application.
4. **[Enterprise security and access controls](/security).** SOC 2 Type II and ISO 27001 certified, with SSO, role-based access control, GDPR & DPA support, and audit logs.
5. **[Self-host in AWS Mumbai today](/self-hosting/deployment/aws).** Need Indian data residency ahead of early 2027? Deploy MIT-licensed Langfuse in your own `ap-south-1` VPC with Terraform or Helm.

### [Cloud India (Early 2027)](/security/data-regions)

Managed Langfuse Cloud on AWS and ClickHouse Cloud in Mumbai.

- Region: AWS `ap-south-1` (Mumbai)
- Analytics store: ClickHouse Cloud (Mumbai)
- Data residency: Stays in India
- Availability: Early 2027

### [Self-host in Mumbai](/self-hosting/deployment/aws)

Deploy Langfuse in your own AWS `ap-south-1` VPC today.

- Infra: AWS Terraform, Kubernetes, Docker
- Storage: ClickHouse, Postgres, S3
- Data residency: 100% in your account
- License: MIT core + Enterprise

### [Cloud EU, US, or JP now](/cloud)

Start on an existing Cloud region today and move to Mumbai at launch.

- Availability: Start immediately
- Free tier: 50k observations/month
- Migration: Update project keys and base URL
- Certifications: SOC 2 Type II, ISO 27001

## One platform for every AI workflow in India

Langfuse Cloud India launches with full platform parity across observability, evaluations, prompt management, metrics, and the AI Gateway, alongside a clear migration path into Mumbai.

### Observability & gateway

Trace every model call, tool invocation, and multi-step agent run in one place.

- **[LLM and agent tracing](/docs/observability/overview):** Capture nested traces, agent graphs, sessions, and user feedback across Python, TypeScript, and OpenTelemetry.
- **[Token, latency, and cost tracking](/docs/observability/features/token-and-cost-tracking):** Track usage and cost across OpenAI, Anthropic, Google Gemini, AWS Bedrock, Sarvam AI, and self-hosted models.
- **[AI Gateway](/docs/gateway/overview):** Route model calls across your providers through Langfuse with central provider credentials, budgets, model access policies, and automatic tracing.
- **[OpenTelemetry native](/integrations/native/opentelemetry):** Ingest OTLP traces from LangGraph, CrewAI, Pydantic AI, Vercel AI SDK, Google ADK, or your existing collector.

### Evaluations & prompts

Test before release, monitor live traffic, and version prompts safely.

- **[Offline experiments and CI gates](/docs/evaluation/get-started/evaluate-experiments):** Build datasets from production traces, compare prompt and model variants against baselines, and block regressions in CI.
- **[Online LLM-as-a-Judge & code evals](/docs/evaluation/get-started/evaluate-production-traffic):** Score production traffic continuously with managed evaluators, custom Python or TypeScript evaluators, and threshold alerts.
- **[Prompt and skill management](/docs/prompt-and-skill-management/overview):** Version prompts and agent skills with staging and production labels, low-latency SDK caching, and instant rollback.
- **[Human annotation queues](/docs/evaluation/evaluation-methods/annotation-queues):** Route edge cases to domain experts, capture corrected outputs, and measure agreement between human labels and LLM judges.

### Starting now & migrating

Instrument today and move cleanly into Mumbai when Langfuse Cloud India opens.

- **[Self-host in AWS Mumbai now](/self-hosting/deployment/aws):** Deploy open-source Langfuse in `ap-south-1` today with Terraform or Kubernetes Helm if you require Indian residency before early 2027.
- **[Switch your SDK to Mumbai at launch](/docs/observability/get-started):** When Mumbai opens, create a project in the India region and update `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, and `LANGFUSE_BASE_URL` in your app.
- **[Portable data and exports](/docs/api-and-data-platform/features/export-to-blob-storage):** Move prompts and datasets with the Public API and SDKs, and schedule Parquet or JSON exports to your own S3, GCS, or Azure bucket.
- **[Set up with your coding agent](/docs/api-and-data-platform/features/agent-skill):** Install the Langfuse Agent Skill so Claude Code, Cursor, or Codex instruments tracing, evals, and prompts following best practices.

## Works with the stack you already use

Trace the models, frameworks, and tools that teams in India build with, including Sarvam AI, Composio, and Smallest AI.

- [OpenAI](/integrations/model-providers/openai-py)
- [LangChain](/integrations/frameworks/langchain)
- [Vercel AI SDK](/integrations/frameworks/vercel-ai-sdk)
- [Sarvam AI](/integrations/model-providers/sarvam)
- [Composio](/integrations/other/composio)
- [Smallest AI](/integrations/model-providers/smallest-ai)

Need another integration? [Browse all 80+ integrations →](/integrations)

## Talk to our India team [#talk-to-india-team]

Planning for Indian data residency, running an enterprise security review, or deploying self-hosted Langfuse in AWS Mumbai ahead of the early 2027 cloud launch? Connect directly with our team using the contact form on `/india` or at [/talk-to-us](/talk-to-us?utm_source=india-landing&utm_campaign=india-cloud).

- **Early 2027 rollout planning:** Align your Mumbai (`ap-south-1`) onboarding timeline, volume requirements, and migration schedule.
- **Data residency and security reviews:** Review AWS and ClickHouse Cloud Mumbai hosting, DPA, SOC 2 Type II, and ISO 27001 controls with your security team.
- **Self-hosting in AWS Mumbai today:** Get architecture guidance for running MIT-licensed or Enterprise Langfuse in your own `ap-south-1` VPC now.
- **Enterprise licensing and support:** Discuss annual volume pricing, SSO and SCIM, RBAC, audit logs, and dedicated onboarding.

## Resources for teams building in India

- [Data regions and residency](/security/data-regions): How Langfuse Cloud isolates regional data and hosts infrastructure across AWS and ClickHouse Cloud.
- [Deploy Langfuse on AWS with Terraform](/self-hosting/deployment/aws): Self-host open-source Langfuse in your own AWS Mumbai (`ap-south-1`) VPC ahead of the early 2027 launch.
- [Observability quickstart](/docs/observability/get-started): Instrument Python, TypeScript, or OpenTelemetry applications and capture production traces in minutes.
- [Langfuse Agent Skill](/docs/api-and-data-platform/features/agent-skill): Let Claude Code, Cursor, or Codex add tracing, evaluations, and prompt management to your codebase.

## FAQ [#faq]

### When does Langfuse Cloud India launch?

Langfuse Cloud India is scheduled to launch in early 2027 on AWS and ClickHouse Cloud in Mumbai (`ap-south-1`). Register for the waitlist at the top of this page to receive launch updates and early onboarding access.

### Where is customer data stored in Langfuse Cloud India?

All customer data, including traces, observations, prompts, datasets, and evaluation scores, is stored and processed on AWS and ClickHouse Cloud in Mumbai (`ap-south-1`), so customer data stays in India. See [Data regions](/security/data-regions).

### Which Langfuse features will be available in the India region?

Langfuse Cloud India launches with full platform parity: LLM and agent [observability](/docs/observability/overview), [evaluations](/docs/evaluation/overview), [prompt and skill management](/docs/prompt-and-skill-management/overview), [custom dashboards](/docs/metrics/features/custom-dashboards), and the [Langfuse AI Gateway](/docs/gateway/overview).

### Can we keep data in India before the early 2027 cloud launch?

Yes. Langfuse is open source (MIT) and you can self-host it in your own AWS Mumbai (`ap-south-1`) VPC today using our [AWS Terraform guide](/self-hosting/deployment/aws) or [Kubernetes Helm chart](/self-hosting/deployment/kubernetes-helm). When Langfuse Cloud India launches, you can stay self-hosted or migrate to the managed region.

### Can we start on another Langfuse Cloud region now and migrate to India later?

Yes. You can start building on our EU, US, or Japan regions today. When Mumbai opens, create a project in the India region and update `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, and `LANGFUSE_BASE_URL` in your application. Prompts and datasets can be moved using the [Public API](/docs/api-and-data-platform/features/public-api), and historical data can be exported via [scheduled blob storage exports](/docs/api-and-data-platform/features/export-to-blob-storage).

### How does Langfuse handle security and compliance?

Langfuse is SOC 2 Type II and ISO 27001 certified and supports GDPR & DPA workflows, client-side [data masking](/docs/observability/features/masking), SSO, [role-based access control](/docs/administration/rbac), and [audit logs](/docs/administration/audit-logs). Review full details in our [Security documentation](/security) or talk to our India team.

## Building AI applications in India?

Register for the Langfuse Cloud India waitlist for early 2027 access in Mumbai (`ap-south-1`), or talk to our India team about self-hosting and enterprise onboarding.

- [Register for waitlist](/india#waitlist)
- [Talk to our India team](/india#talk-to-india-team)
- [Deploy self-hosted on AWS Mumbai](/self-hosting/deployment/aws)
