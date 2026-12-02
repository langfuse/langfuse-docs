---
title: Langfuse for Government
description: Trace, evaluate and govern AI agents inside your own security boundary. Self-hosted Langfuse on FIPS 140-3 validated cryptographic modules, Iron Bank-hardened images and ClickHouse Government.
---

# Govern every AI agent, inside your boundary

Langfuse for Government (self-hosted)

The open source LLM engineering platform, in a Government edition that runs fully air-gapped on FIPS 140-3 validated cryptography, Iron Bank base images and ClickHouse Government.

[Talk to us](/talk-to-us?deployment=self-hosted), [Read the docs](/self-hosting/configuration/hardening#hardening-for-government)

- **FIPS 140-3:** validated cryptographic modules
- **Iron Bank:** hardened UBI 9 base images
- **0:** telemetry sent to Langfuse
- **MIT:** licensed open source core

## Everything runs inside your boundary, down to the database

Figure: Langfuse for Government deployment.

Everything runs inside your boundary: on-premises, in a private cloud or air-gapped.

1. Your mission agents, chat assistants and internal apps send traces to Langfuse for Government over OpenTelemetry or the SDKs.
2. The Langfuse Platform runs tracing, evaluations, prompt management and the AI Gateway in FIPS mode on hardened images.
3. ClickHouse Government stores traces, observations and scores on hardened, self-managed infrastructure.
4. LLM-as-a-judge, the playground and the gateway call models inside your enclave.

Nothing goes to Langfuse: no telemetry and no vendor access.

## An AI platform that doesn't become a new exfiltration path

- **Sovereignty.** Your prompts, traces and evaluations never leave your environment. A [Government license key](/self-hosting/license-key#government) sends [no telemetry](/self-hosting/security/telemetry#can-i-disable-telemetry), there is no vendor access, and [evaluations](/resources/engineering/air-gapped-llm-observability#model-endpoint) run against model endpoints inside your boundary.
- **Provable hardening.** Hardening your assessor can check. [FIPS mode](/self-hosting/configuration/fips-mode) runs all cryptography on FIPS 140-3 validated modules in approved mode and refuses to start if it can't. The [images](/self-hosting/configuration/hardening#hardened-images) are built on Iron Bank-hardened Red Hat UBI 9.
- **The full platform.** The same Langfuse commercial AI teams use, with nothing stripped out: [agent tracing](/docs/observability/overview), [evaluations](/docs/evaluation/overview), [prompt management](/docs/prompt-management/overview) and the AI Gateway, plus every [Enterprise control](/self-hosting/license-key#included-features).
- **Open and inspectable.** Open source you can read, on open standards you already use. The core is [MIT-licensed](https://github.com/langfuse/langfuse/blob/main/LICENSE), [OpenTelemetry-native](/integrations/native/opentelemetry) and works with [100+ frameworks and models](/integrations), including the ones authorized in your enclave.

## The full Langfuse platform, hardened for government

- **[The full Langfuse platform](/docs):** Trace every model call and agent step, score quality, manage prompts, and track cost and latency. No usage, user or project limits. Includes tracing, sessions, LLM-as-a-judge, annotation queues, datasets, experiments, prompt management, dashboards and the AI Gateway.
- **[FIPS mode](/self-hosting/configuration/fips-mode):** All cryptography runs on FIPS 140-3 validated modules in approved mode. Langfuse refuses to start when it can't.
- **[Hardened images](/self-hosting/configuration/hardening#hardened-images):** Built on Iron Bank-hardened Red Hat UBI 9. Non-root, no package manager, and your scanners see every package.
- **[Zero telemetry](/self-hosting/security/telemetry#can-i-disable-telemetry):** Deployments with a Government key send nothing back to Langfuse, whatever other settings say.
- **[Air-gapped deployment](/resources/engineering/air-gapped-llm-observability):** Install and run with no internet connection. Mirror the images into your registry and restrict outbound calls with URL allowlists.
- **[Runs on ClickHouse Government](/pricing-self-host#government):** Traces sit on ClickHouse Government, the hardened, self-managed database edition, supported by the same vendor.
- **[Enterprise governance](/self-hosting/license-key#included-features):** Audit logs, project-level RBAC, SCIM, SSO enforcement, data retention and server-side data masking, all included.

## How it works: same Helm chart, two settings

The Government edition is the same Langfuse, unlocked by a license key and enforced at startup.

```bash
LANGFUSE_EE_LICENSE_KEY=lf_gov_...
LANGFUSE_REQUIRE_FIPS=true
```

1. **Get a Government key.** Talk to our public sector team. We issue trial and production keys. See [License keys](/self-hosting/license-key).
2. **Deploy on FIPS-mode hosts.** Use the standard Helm chart, Docker Compose or Terraform templates, with ClickHouse Government underneath. Mirror the images into your registry. See [Helm](/self-hosting/deployment/kubernetes-helm) and [Requirements](/self-hosting/configuration/fips-mode#fips-requirements).
3. **Set two variables.** Add the key and turn on FIPS mode on the web and worker containers. A running container has passed the FIPS checks. See [Enable FIPS mode](/self-hosting/configuration/fips-mode#enable-fips-mode).

## FAQ for assessors: questions your ISSO will ask

### Is Langfuse FIPS certified?

No product is. The Cryptographic Module Validation Program validates cryptographic modules, not products. In [FIPS mode](/self-hosting/configuration/fips-mode), Langfuse runs its cryptography on FIPS 140-3 validated modules (CMVP #5573 and #5247) in approved mode and checks this at startup.

### What data leaves our environment?

None. Traces, prompts and evaluation data stay in your databases and object storage. Deployments with a Government key send no [telemetry](/self-hosting/security/telemetry#can-i-disable-telemetry), and Langfuse has no access to your instance.

### Can it run fully air-gapped?

Yes. Mirror the images into your registry; nothing calls out. Evaluations that use a model need a model endpoint reachable inside your environment. See [air-gapped LLM observability](/resources/engineering/air-gapped-llm-observability).

### What do we need to provide?

Kubernetes or containers on hosts booted in FIPS mode, Postgres, Redis, S3-compatible object storage, and ClickHouse Government. You run those supporting services on validated modules. See the [FIPS requirements](/self-hosting/configuration/fips-mode#fips-requirements).

### Which models and frameworks does it work with?

Any. Langfuse is OpenTelemetry-native with 100+ [integrations](/integrations), and connects to any model endpoint authorized in your environment.

### How is this different from open source Langfuse?

The open source core is free and always will be, and many teams start there. Government adds what a program is accountable for: audit logs, project-level access control, retention policies, server-side masking, a FIPS mode that enforces itself, and a vendor with a support SLA. See [license keys](/self-hosting/license-key).

## Talk to our public sector team

Get a trial Government key, plan a proof of concept in a disconnected environment, or walk your assessor through the evidence. [Talk to us](/talk-to-us?deployment=self-hosted).
