---
title: Langfuse AI Gateway
description: One open source entry point for all AI usage in your company. See every model call, who made it and what it cost, natively traced in Langfuse.
---

# Control all AI usage

Langfuse AI Gateway

AI now runs in every team and across applications. Govern your AI traffic centrally, with every call traced in Langfuse.

[Get started for free](/cloud), [Self-host](/self-hosting/configuration/ai-gateway)

Used by [Ramp](/users/ramp), [Canva](/users/canva), Expedia Group, Pigment, [Khan Academy](/users/khan-academy), [Hugging Face](/users/hugging-face), Intuit and [SumUp](/users/sumup).

## Trace every AI call, so you know what it costs, who uses it, and what for

Figure: AI Gateway overview.

1. Coding agents such as Claude Code, Codex and OpenCode, and your own apps, send requests to the AI Gateway, which runs in Langfuse.
2. The AI Gateway authorizes the gateway key, maps the model to a provider request and routes tool calls to MCP servers.
3. The AI Gateway calls the model provider (Anthropic, OpenAI, Google AI, Bedrock and more) or the MCP server (GitHub, Linear, Sentry and more) and returns the response.
4. On the Langfuse Platform, you apply Evals, Topics, Alerts and more on your traces.

## From AI spend to better AI usage

- **See all spend.** Monitor and govern all AI spend in real time, not when the monthly invoice arrives. The [spend dashboard](/docs/gateway/features/analytics) shows cost by model, user and key, [attributed](/docs/gateway/features/api-keys#key-metadata) to each person, service or team.
- **Cap model costs.** Set daily, weekly or monthly [budgets](/docs/gateway/features/budgets). Requests stop at the limit, with [email warnings](/docs/gateway/features/budgets#email-alerts) at 85% and 95%.
- **Govern access and data.** [Approve models](/docs/gateway/features/models#model-access-policies) centrally with access policies and limit each key to the models it needs. [Revoke keys](/docs/gateway/features/api-keys#key-types) instantly, route [MCP servers](/docs/gateway/features/mcp-gateway) with centralized OAuth and tool policies, and add [guardrails](/docs/gateway/features/guardrails) for PII and secrets.
- **Keep agents running.** When a provider is down or rate limited, requests [fall back](/docs/gateway/features/virtual-models#routing) to the next model, without changing client code. [Virtual models](/docs/gateway/features/virtual-models) put one model name in front of several providers and split traffic between them by weight.
- **Improve AI usage.** Learn what your teams use AI for, what works and what wastes money, so you can make it better. Every call becomes a [Langfuse trace](/docs/gateway/features/tracing#ingestion-modes) you can run [evals](/docs/evaluation/overview) on, or [ask Halo](/docs/api-and-data-platform/features/halo) about.

## Get everything you need in a gateway, included in Langfuse

- **[Your providers, one endpoint](/docs/gateway/features/models#supported-providers):** Connect your own provider accounts, with no markup on tokens. Each provider keeps its own API format. Supported providers: OpenAI, Anthropic, Alibaba Cloud (Model Studio), Amazon Bedrock, Google AI Studio, Google Vertex AI, Microsoft Azure (Foundry), OpenRouter, Vercel AI Gateway and xAI.
- **[Budgets](/docs/gateway/features/budgets):** Avoid overspending by setting spend limits per key, per user, per group, or for the whole organization. Get notified before hitting the limit.
- **[Gateway keys](/docs/gateway/features/api-keys):** Self-serve keys for every user, each traceable to its owner. Set an expiry or revoke a key to stop traffic instantly.
- **[Spend dashboard](/docs/gateway/features/analytics):** Real-time spend by model, provider, user and key, instead of a delayed monthly invoice. Get alerted when spend approaches or exceeds a threshold.
- **[Virtual models](/docs/gateway/features/virtual-models):** Route one model name across several providers. Split traffic by weight and fall back to the next model when a provider fails.
- **[Model controls](/docs/gateway/features/models#model-access-policies):** Decide which models each group, user, or API key can call with model access policies and per-key patterns.
- **[MCP Gateway](/docs/gateway/features/mcp-gateway):** Route and govern MCP servers with centralized OAuth, virtual MCP servers, tool-level access policies, and native tracing.
- **[Guardrails](/docs/gateway/features/guardrails):** Block, redact or log PII, secrets, prompt injection and custom patterns in requests and responses.
- **[Native Langfuse integration](/docs/gateway/features/tracing):** Every call becomes a Langfuse trace in real time, with no code changes. Run evals and Topics on gateway traffic to learn how your teams use AI.

## How it works: change the base URL, keep the rest

1. **Connect your providers.** Add your own provider accounts. You keep your contracts and pricing, with no markup. [Read the docs](/docs/gateway/features/models)
2. **Create gateway keys.** Users create their own keys, without waiting on an admin. Each key gets its own models and budget, and you can revoke it anytime. [Read the docs](/docs/gateway/features/api-keys)
3. **Change one URL.** Point your apps and coding agents at the gateway. Nothing else changes, and every call is traced in Langfuse. [Read the docs](/docs/gateway/get-started/first-request)

```diff
 client = OpenAI(
-  api_key="sk-proj-••••••••",
+  # EU region. US: gateway.us.cloud.langfuse.com
+  base_url="https://gateway.cloud.langfuse.com/openai/v1",
+  api_key="<your-gateway-key>",
 )
```

## Open source: self-host it in your own infrastructure

MIT-licensed, like the rest of Langfuse. Run it as a single 22 MB Docker image, or use it managed on Langfuse Cloud.

1. **Deploy the gateway.** Ships with the Docker Compose setup and Helm chart. See [Docker Compose](/self-hosting/deployment/docker-compose#ai-gateway) and [Helm](/self-hosting/deployment/kubernetes-helm#ai-gateway).
2. **Give it a public URL.** Serve it on its own host name over HTTPS. See [Public URL and TLS](/self-hosting/configuration/ai-gateway#public-url).
3. **Connect providers and hand out keys.** Add provider accounts and create gateway keys. See [Admin setup](/docs/gateway/get-started/admin-setup).

## Get Updates

Get an email when we ship new features and providers. Gateway updates only, no spam. Subscribe on [the AI Gateway launch post](/blog/introducing-gateway).
