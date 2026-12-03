---
title: Langfuse for Government
description: Trace, evaluate and govern every AI system inside your boundary. Self-hosted and fully air-gapped, on FIPS 140-3 validated cryptographic modules and Iron Bank-hardened images, with no telemetry.
---

# Govern your AI inside your walls

Langfuse for Government (self-hosted)

A full AI engineering platform that fits your security needs. Fully air-gapped, on FIPS 140-3 validated cryptographic modules.

[Talk to us](/talk-to-us?deployment=self-hosted), [Read the docs](/self-hosting/configuration/hardening#hardening-for-government)

Used by [Merck](/users/merckgroup), Cisco, Intuit, Samsara, [Trade Republic](/users/trade-republic), [SumUp](/users/sumup), [Canva](/users/canva) and [Ramp](/users/ramp).

## See, test and govern every AI agent you run, without a single trace leaving your boundary

Figure: Langfuse for Government inside your network.

1. Your apps and agents (agents, LLM apps, coding agents, OpenTelemetry) send traces and model calls to Langfuse, which runs in your network.
2. Langfuse Web and Worker handle tracing and evaluations, prompts and audit logs. The AI Gateway (beta) applies gateway keys, budgets and guardrails on PII and secrets.
3. Langfuse stores data in your Postgres, ClickHouse, Redis and S3-compatible storage, and calls your own model endpoints for evaluations and the gateway.
4. Nothing crosses the boundary: no telemetry, no vendor access, no connection back.

## The full AI engineering platform, nothing stripped out

- **Account for every AI decision.** Know who, what, when and why for every model call and every step an agent takes. [Traces](/docs/observability/overview), sessions and users are stored in your own databases.
- **Prove quality before and after release.** Catch the mistake before the public does, and keep the evidence that you checked. Run [evaluations](/docs/evaluation/overview) with LLM-as-a-Judge, annotation queues and experiments on datasets, and release [prompt versions](/docs/prompt-management/overview) with protected labels.
- **Control AI at the entry point (beta).** Route model calls from apps and coding agents through the [AI Gateway](/gateway). Hand out gateway keys instead of provider keys, approve models, set budgets and add [guardrails](/docs/gateway/features/guardrails) for PII and secrets. Every call becomes a trace.
- **Govern who sees what.** The same Langfuse commercial AI teams use, with every Enterprise control: [audit logs](/docs/administration/audit-logs), project-level RBAC, SCIM, SSO enforcement, [data retention](/docs/administration/data-retention) and server-side masking. No usage, user or project limits.

## Hardening your assessor can check

- **[Government license key](/self-hosting/license-key#government):** One key turns a standard Langfuse deployment into the Government edition: everything in Enterprise, plus FIPS mode and no telemetry.
- **[FIPS mode](/self-hosting/configuration/fips-mode):** Runs all of Langfuse's cryptography on FIPS 140-3 validated modules in approved mode, and refuses to start when it cannot.
- **[Hardened images](/self-hosting/configuration/hardening#hardened-images):** Web and worker images are built on Iron Bank-hardened Red Hat UBI 9, run as non-root, and ship no package manager, curl or Python.
- **[No telemetry](/self-hosting/security/telemetry):** A Government license sends no telemetry to Langfuse, whatever other flags are set. No vendor access, no connection back.
- **[Air-gapped deployment](/resources/engineering/air-gapped-llm-observability):** Install and run with no internet connection. Mirror the images into your own registry and deploy with Docker Compose or Helm.
- **[Access control](/self-hosting/configuration/hardening#access):** Disable open sign-up, enforce SSO with your identity provider, and restrict where Langfuse may connect with outbound URL allowlists.
- **[Open and inspectable](/handbook/chapters/open-source):** MIT-licensed core your assessor can read. OpenTelemetry-native, with 100+ integrations and whichever models are authorized in your enclave.

## How it works: same Helm chart, two settings

1. **Mirror the images.** Copy the hardened web and worker images into your internal registry, or build them from source on Iron Bank base images. [Read the docs](/self-hosting/configuration/hardening#hardened-images)
2. **Deploy on FIPS-mode hosts.** Use the standard Helm chart. Postgres, ClickHouse, Redis and blob storage run inside your network, on validated modules. [Read the docs](/self-hosting/configuration/fips-mode#fips-requirements)
3. **Set two variables.** Add your Government license key and turn on FIPS mode. Langfuse checks the modules at startup and fails closed. [Read the docs](/self-hosting/configuration/fips-mode#enable-fips-mode)

```bash
# web and worker
LANGFUSE_EE_LICENSE_KEY=lf_gov_••••••••
LANGFUSE_REQUIRE_FIPS=true
```

## Air-gapped: every component runs in your network

Langfuse is open source and does not require internet access. Every component of a deployment runs in your network, and nothing is sent to Langfuse. See the [air-gapped deployment guide](/resources/engineering/air-gapped-llm-observability).

1. **Langfuse Web and Worker:** Container images mirrored to your internal registry
2. **Postgres, Redis or Valkey:** Self-managed, or a managed service in your environment
3. **ClickHouse:** Self-managed, for example with the ClickHouse Kubernetes Operator
4. **Blob storage:** Any S3-compatible store inside the network
5. **SDKs and OpenTelemetry:** Your applications send traces to the internal Langfuse URL
6. **Model endpoint:** Optional, for LLM-as-a-Judge, the Playground and the AI Gateway

## FAQ

### Does Langfuse need internet access?

No. Langfuse does not require internet access. The release check fails gracefully, and deployments with a Government license send no telemetry. See the [list of hostnames Langfuse contacts](/self-hosting/security/telemetry#hostnames) to configure an egress firewall.

### Is Langfuse FIPS certified?

The Cryptographic Module Validation Program validates modules, not products, so Langfuse holds no certificate of its own. In FIPS mode, Langfuse uses validated modules (CMVP #5573 and #5247) in approved mode and checks this at startup. The host must boot in FIPS mode, and you run Postgres, ClickHouse, Redis, blob storage and TLS termination on validated modules. [FIPS mode](/self-hosting/configuration/fips-mode).

### Is Langfuse FedRAMP authorized?

FedRAMP authorizes cloud services. Langfuse for Government is self-hosted software that runs in your own authorized environment, so it becomes part of your system's authorization boundary.

### Which features need a model endpoint?

Tracing, prompt management, datasets, dashboards, annotation queues and scores work without model access. LLM-as-a-Judge, the Playground, prompt experiments and the AI Gateway need a model endpoint reachable inside your network, such as an internally hosted model behind an OpenAI-compatible API. [What needs a model endpoint](/resources/engineering/air-gapped-llm-observability#model-endpoint).

### Are the hardened images available for arm64?

Yes, the images are published for linux/amd64 and linux/arm64. The FIPS certificate's tested environments list Red Hat Enterprise Linux 9 on x86_64 and IBM platforms, so confirm other hosts and arm64 with your assessor.

### How is Langfuse for Government priced?

Government is its own plan with custom pricing, listed on the [self-hosted pricing page](/pricing-self-host). [Talk to us](/talk-to-us?deployment=self-hosted) for a trial or production Government key.

## Talk to the public sector team

Get a trial or production Government key, and help from named engineers to deploy and operate Langfuse inside your boundary.

[Talk to us](/talk-to-us?deployment=self-hosted), [Air-gapped guide](/resources/engineering/air-gapped-llm-observability)
