---
title: Langfuse for Government
description: State-of-the-art AI engineering platform that fits your security needs. Self-hosted and fully air-gapped, on FIPS validated cryptographic modules, with no telemetry.
---

# Govern your AI inside your walls

Langfuse for Government (self-hosted)

State-of-the-art AI engineering platform that fits your security needs. Fully air-gapped, on FIPS validated cryptographic modules.

[Start free](/self-hosting), [Read the docs](/self-hosting/configuration/hardening#hardening-for-government)

Used by GovTech, Allocore, Arizona State University, Town of Cary and the State of California Office of Data and Innovation.

## Some agents cannot fail

- **Account for every AI decision.** Every model call and agent step is a [trace](/docs/observability/overview): who asked, what happened and why.
- **Prove quality before and after release.** Run [evaluations](/docs/evaluation/overview) on datasets before release, and score live traffic after it.
- **Control AI at the entry point with AI Gateway (beta).** Route every model call through the [AI Gateway](/gateway), with approved models, budgets and [guardrails](/docs/gateway/features/guardrails).

## Your data can't leave your environment

- **Runs inside your boundary.** Every component runs in your network, [fully air-gapped](/resources/engineering/air-gapped-llm-observability). No telemetry, no connection back.
- **Hardening your assessor can check.** [FIPS mode](/self-hosting/configuration/fips-mode) on validated modules, and [hardened images](/self-hosting/configuration/hardening#hardened-images) on Iron Bank UBI 9.
- **Open and inspectable.** An [MIT-licensed core](/handbook/chapters/open-source) your assessor can read, built on OpenTelemetry.

## See, test and govern every AI agent you run, without a single trace leaving your boundary

Figure: Langfuse for Government inside your network.

1. Your apps and agents (agents, LLM apps, coding agents, OpenTelemetry) send traces and model calls to Langfuse, which runs in your network.
2. Langfuse Web and Worker handle tracing and evaluations, prompts and audit logs. The AI Gateway (beta) applies gateway keys, budgets and guardrails on PII and secrets.
3. Langfuse stores data in your Postgres, ClickHouse, Redis and S3-compatible storage, and calls your own model endpoints for evaluations and the gateway.
4. Nothing crosses the boundary: no telemetry, no vendor access, no connection back.

## Get started: same Helm chart, two settings

1. **Mirror the images.** Copy the hardened web and worker images into your internal registry, or build them from source on Iron Bank base images. [Read the docs](/self-hosting/configuration/hardening#hardened-images)
2. **Deploy on FIPS-mode hosts.** Use the standard Helm chart. Postgres, ClickHouse, Redis and blob storage run inside your network, on validated modules. [Read the docs](/self-hosting/configuration/fips-mode#fips-requirements)
3. **Set two variables.** Add your Government license key and turn on FIPS mode. Langfuse checks the modules at startup and fails closed. [Read the docs](/self-hosting/configuration/fips-mode#enable-fips-mode)

```bash
# web and worker
LANGFUSE_EE_LICENSE_KEY=lf_gov_••••••••
LANGFUSE_REQUIRE_FIPS=true
```
