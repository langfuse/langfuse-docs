---
title: Langfuse Government
description: State-of-the-art AI engineering platform that fits your security needs. Self-hosted and fully air-gapped, on FIPS validated cryptographic modules, with no telemetry.
---

# Govern AI agents inside your walls

Langfuse Government (self-hosted)

State-of-the-art AI engineering platform that fits your security needs. Fully air-gapped, on FIPS validated cryptographic modules.

[Talk to us](/talk-to-us?deployment=self-hosted), [Read docs](/self-hosting/configuration/hardening#hardening-for-government)

Used by GovTech Singapore, Allocore, Arizona State University, the Town of Cary and the California Office of Data and Innovation.

## Deploy high-quality AI agents, without data leaving your environment

- **Account for every AI decision.** Every model call, agent step and [AI Gateway](/gateway) request is a [trace](/docs/observability/overview): who asked, what happened and why.
- **Prove quality before and after release.** Run [evaluations](/docs/evaluation/overview) as [experiments](/docs/evaluation/experiments/experiments-via-ui) on datasets before release, ship prompts behind [protected labels](/docs/prompt-management/features/prompt-version-control#protected-prompt-labels), and [score](/docs/evaluation/scores/overview) live traffic after it.
- **Find and solve issues in real time.** [Topics](/docs/observability/features/topics) group traces by the problems they share, [dashboards](/docs/metrics/features/custom-dashboards) track them over time, and [alerts](/docs/observability/features/alerts) notify your team when a metric crosses its threshold.
- **Govern AI at the entry point.** Route every model call from your apps and coding agents through the [AI Gateway](/docs/gateway/overview) on your infrastructure, with per-key [model access](/docs/gateway/features/models), [budgets](/docs/gateway/features/budgets) and [guardrails](/docs/gateway/features/guardrails).
- **Runs inside your boundary.** Every component runs in your network, [fully air-gapped](/resources/engineering/air-gapped-llm-observability). No telemetry, no connection back.
- **Open and inspectable.** An [MIT-licensed core](/handbook/chapters/open-source) your assessor can read, built on OpenTelemetry.

## Enterprise security and compliance

- **[Air-gapped deployment](/resources/engineering/air-gapped-llm-observability):** Install and run with no internet connection. Every component runs in your network, and nothing is sent to Langfuse.
- **[Validated cryptography](/self-hosting/configuration/fips-mode):** FIPS mode runs Langfuse's cryptography on FIPS 140-3 validated modules in approved mode, and refuses to start when it cannot.
- **[Hardened images](/self-hosting/configuration/hardening#hardened-images):** Web and worker images are built on Iron Bank-hardened Red Hat UBI 9. Non-root, no package manager, and every package visible to your scanners.
- **[Zero telemetry](/self-hosting/security/telemetry#can-i-disable-telemetry):** A deployment with a Government license key never sends telemetry. No vendor access, no connection back.
- **[Project-level RBAC](/docs/administration/rbac):** Give each member a role per project, from viewer to owner, so teams only see their own traces.
- **[Audit logs](/docs/administration/audit-logs):** Record who changed and who read what, including trace access, and export the log for review.
- **[SCIM and IAM auth](/docs/administration/scim-and-org-api):** Provision users and roles from your identity provider, and connect to storage and models with IAM roles instead of keys.
- **[Hardening](/self-hosting/configuration/hardening):** Harden the deployment for your assessment: SSO-only sign-in, session lifetimes, outbound URL allowlists and data retention.
- **[Support](/support):** Named engineers help you deploy and operate Langfuse inside your boundary, in a dedicated Slack or Teams channel.

## Self-host Langfuse inside the isolated network

**Deployment architecture: your infrastructure (VPC / on-premises)**

UI, API, and SDK clients send requests to [Langfuse Web](/self-hosting/deployment/infrastructure/containers) (`langfuse/langfuse`), which serves the UI and APIs. [Langfuse Worker](/self-hosting/deployment/infrastructure/containers) (`langfuse/worker`) processes events asynchronously.

| Storage service                                                          | Purpose                                | Connections                                         |
| ------------------------------------------------------------------------ | -------------------------------------- | --------------------------------------------------- |
| [PostgreSQL](/self-hosting/deployment/infrastructure/postgres)           | Transactional data                     | Web → PostgreSQL; Worker → PostgreSQL               |
| [Redis / Valkey](/self-hosting/deployment/infrastructure/cache)          | Cache and job queue                    | Web → Redis / Valkey; Redis / Valkey → Worker       |
| [ClickHouse](/self-hosting/deployment/infrastructure/clickhouse)         | Observability data                     | Web → ClickHouse; Worker → ClickHouse               |
| [S3 / Blob storage](/self-hosting/deployment/infrastructure/blobstorage) | Raw events and multi-modal attachments | Web → S3 / Blob storage; Worker → S3 / Blob storage |

Both containers can optionally connect to [LLM providers](/self-hosting/deployment/infrastructure/llm-api): Web for the playground, Worker for evaluations. Bring your own LLM API; it can also run in the same VPC or a peered VPC.

The optional [Langfuse AI Gateway](/self-hosting/configuration/ai-gateway) (`langfuse/ai-gateway`) receives model requests from apps and coding agents. Gateway → Web resolves gateway API keys and uploads traces; Gateway → LLM providers relays the requests.

[Self-hosting for government →](/self-hosting/configuration/hardening#hardening-for-government)

## Trusted by leading government entities around the world

> [Quote from GovTech Singapore]
>
> [Name], [Role] at GovTech Singapore

[All customer stories →](/users)

## Get started: same Helm chart, two settings

1. **Mirror the images.** Copy the hardened web and worker images into your internal registry, or build them from source on Iron Bank base images. [Read the docs](/self-hosting/configuration/hardening#hardened-images)
2. **Deploy on FIPS-mode hosts.** Use the standard Helm chart. Postgres, ClickHouse, Redis and blob storage run inside your network, on validated modules. [Read the docs](/self-hosting/configuration/fips-mode#fips-requirements)
3. **Set two variables.** Add your Government license key and turn on FIPS mode. Langfuse checks the modules at startup and fails closed. [Get a license key](/talk-to-us?deployment=self-hosted), [Read the docs](/self-hosting/configuration/fips-mode#enable-fips-mode)

```bash
# web and worker
LANGFUSE_EE_LICENSE_KEY=lf_gov_••••••••
LANGFUSE_REQUIRE_FIPS=true
```

## FAQ

### Is Langfuse FIPS certified?

The FIPS program validates cryptographic modules, not products. In [FIPS mode](/self-hosting/configuration/fips-mode), Langfuse runs its cryptography on FIPS 140-3 validated modules in approved mode, and checks this at startup.

### What happens to our data?

It stays on your infrastructure. Langfuse has no access, and a deployment with a Government license key sends [no telemetry](/self-hosting/security/telemetry#can-i-disable-telemetry).

### What infrastructure do we have to provide?

Kubernetes or containers on FIPS-mode hosts, plus Postgres, Redis, ClickHouse and S3-compatible blob storage. See the [requirements](/self-hosting/configuration/fips-mode#fips-requirements).

### What does it cost?

Government is its own plan with custom pricing. [Talk to us](/talk-to-us?deployment=self-hosted).

## Get updates

Get the Langfuse newsletter with new features and releases. Subscribe on [langfuse.com/government](/government#updates).
