---
title: Langfuse at AWS re:Invent 2026
description: Ship reliable AI agents on AWS with Langfuse. Find the Langfuse team in Las Vegas, Nov 30 to Dec 4, and every way to use Langfuse with AWS.
---

# Ship reliable AI agents on AWS

Langfuse at AWS re:Invent, Las Vegas, Nov 30 to Dec 4, 2026.

Trace, evaluate, and debug the agents you build on AWS with open source Langfuse.

[Start for free](/cloud)

Find us at ClickHouse booth #706 on the Venetian expo floor, with live demos of tracing and evaluations for agents on AWS, Nov 30 to Dec 3.

## Start improving your agents in under 5 minutes

Free tier: 50k observations/month. No credit card required. [Start for free](/cloud) or read the [documentation](/docs).

## Meet Langfuse in Las Vegas [#events]

Times are Pacific Time.

- **Booth (Nov 30 to Dec 3):** ClickHouse booth #706. Expo floor, Venetian. Live demos all week.
- **Partners LIVE! (Tue, Dec 1, 11:20 am):** AWS Partners LIVE! AI segment. AWS Partner Zone, booth #1686-E, Venetian.
- **Breakout (Tue, Dec 1, 3:00 pm):** Open source agent observability and evals with AgentCore and Langfuse. MGM Grand, session AIM278-S.
- **Evening (Tue, Dec 1, 9:00 pm):** House Party with The Chainsmokers, by ClickHouse. Intrigue, Wynn. [Request a ticket](https://clickhouse.com/houseparty/reinvent).
- **Workshop (Wed, Dec 2 and Thu, Dec 3):** Observability for AI agents: Strands, OpenTelemetry, and Langfuse. Session OPN304. Wednesday 12:30 pm at Caesars Forum, Forum 101. Thursday 3:00 pm at Wynn/Encore, Brahms 4.
- **Community (Thu, Dec 3, 7:30 am):** Morning Traces in Las Vegas (Langfuse community run). The Campanile Tower at The Venetian (at the fountain). Relaxed 5km run. [Register on Luma](https://luma.com/fjoz7ymk).

## Langfuse works with the AWS stack you use [#integrations]

Start with Strands Box, Bedrock AgentCore, and Bedrock in the AI Gateway.

### Strands Box

New. Trace a Strands agent running in Strands Box, with the Langfuse credential kept outside the agent process.

- [Strands Box guide](/integrations/frameworks/strands-box)

### Amazon Bedrock AgentCore

Trace every model call, tool call, and agent step from agents running on AgentCore.

- [AgentCore guide](/integrations/frameworks/amazon-agentcore)

### Bedrock in the AI Gateway

Call Bedrock models through the Langfuse AI Gateway with your own credentials.

- [Add a Bedrock connection](/docs/gateway/get-started/admin-setup#add-provider-connections)

### More AWS guides

Agents:

- [Strands Agents](/integrations/frameworks/strands-agents)
- [Amazon Bedrock Agents](/integrations/model-providers/amazon-bedrock-agents)

Models:

- [Amazon Bedrock tracing](/integrations/model-providers/amazon-bedrock)
- [Bedrock for Playground and LLM-as-a-judge](/docs/administration/llm-connection)

Coding agents:

- [Kiro IDE](/integrations/developer-tools/kiro)
- [Kiro CLI](/integrations/developer-tools/kiro-cli)

Data:

- [Export to Amazon S3](/docs/api-and-data-platform/features/export-to-blob-storage)
- [External S3 media](/docs/observability/features/multi-modality#external-s3-media)

From AWS:

- [Continuous evaluation with AgentCore and Langfuse (sample)](https://github.com/awslabs/amazon-bedrock-agentcore-samples/tree/main/03-integrations/AgentOps-Langfuse)
- [Langfuse tracing for AgentCore Runtime (sample)](https://github.com/awslabs/amazon-bedrock-agentcore-samples/tree/main/03-integrations/3p-observability/langfuse)
- [AgentCore Observability docs](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/observability-configure.html)

## Run Langfuse on AWS [#deploy]

Langfuse Cloud runs on AWS in the US, EU, Japan, and HIPAA [data regions](/security/data-regions). Or deploy Langfuse in your own AWS account: the official Terraform module deploys Langfuse to EKS with Aurora PostgreSQL, ElastiCache, S3, and ClickHouse.

- [Self-host on AWS with Terraform](/self-hosting/deployment/aws)
- [Amazon S3 with AWS KMS encryption](/self-hosting/deployment/infrastructure/blobstorage#using-aws-kms-encryption)
- [Code evaluators on AWS Lambda](/self-hosting/configuration/code-evaluators)
- [Halo with Amazon Bedrock](/self-hosting/configuration/halo#configure-the-model)
- [Sign in with AWS Cognito](/self-hosting/security/authentication-and-sso)

## Ship reliable AI agents on AWS

Free tier: 50k observations/month. No credit card required. [Start for free](/cloud).
