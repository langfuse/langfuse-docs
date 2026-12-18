import { registerTelemetry } from "ai";
import {
  isDefaultExportSpan,
  LangfuseSpanProcessor,
  type ShouldExportSpan,
} from "@langfuse/otel";
import { LangfuseVercelAiSdkIntegration } from "@langfuse/vercel-ai-sdk";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { AiSdkSpanProcessor } from "./aiSdkSpanProcessor";

const MCP_SERVER_SCOPES = new Set([
  "@modelcontextprotocol/server",
  "mcp-handler",
]);

// Exclude MCP server spans from public demo projects so docs MCP traffic
// (including submitFeedback payloads) only reaches internal Langfuse projects.
export const shouldExportDemoSpan: ShouldExportSpan = ({ otelSpan }) =>
  isDefaultExportSpan(otelSpan) &&
  !MCP_SERVER_SCOPES.has(otelSpan.instrumentationScope.name);

export const shouldExportDocsMcpSpan: ShouldExportSpan = ({ otelSpan }) =>
  isDefaultExportSpan(otelSpan) &&
  otelSpan.instrumentationScope.name === "@modelcontextprotocol/server";

function initializeTracing() {
  const realtimeIngestionHeaders = {
    "x-langfuse-ingestion-version": "4",
  };

  const euSpanProcessor = new LangfuseSpanProcessor({
    publicKey: process.env.NEXT_PUBLIC_EU_LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.EU_LANGFUSE_SECRET_KEY,
    baseUrl: process.env.NEXT_PUBLIC_EU_LANGFUSE_BASE_URL,
    additionalHeaders: realtimeIngestionHeaders,
    shouldExportSpan: shouldExportDemoSpan,
  });

  const usSpanProcessor = new LangfuseSpanProcessor({
    publicKey: process.env.NEXT_PUBLIC_US_LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.US_LANGFUSE_SECRET_KEY,
    baseUrl: process.env.NEXT_PUBLIC_US_LANGFUSE_BASE_URL,
    additionalHeaders: realtimeIngestionHeaders,
    shouldExportSpan: shouldExportDemoSpan,
  });

  const jpSpanProcessor = new LangfuseSpanProcessor({
    publicKey: process.env.NEXT_PUBLIC_JP_LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.JP_LANGFUSE_SECRET_KEY,
    baseUrl: process.env.NEXT_PUBLIC_JP_LANGFUSE_BASE_URL,
    additionalHeaders: realtimeIngestionHeaders,
    shouldExportSpan: shouldExportDemoSpan,
  });

  const hasDedicatedDocsMcpProject = Boolean(
    process.env.DOCS_MCP_LANGFUSE_PUBLIC_KEY &&
    process.env.DOCS_MCP_LANGFUSE_SECRET_KEY,
  );

  const internalSpanProcessor = new LangfuseSpanProcessor({
    publicKey: process.env.NEXT_PUBLIC_INTERNAL_LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.INTERNAL_LANGFUSE_SECRET_KEY,
    baseUrl: process.env.NEXT_PUBLIC_INTERNAL_LANGFUSE_BASE_URL,
    additionalHeaders: realtimeIngestionHeaders,
    shouldExportSpan: hasDedicatedDocsMcpProject
      ? shouldExportDemoSpan
      : ({ otelSpan }) =>
          isDefaultExportSpan(otelSpan) &&
          otelSpan.instrumentationScope.name !== "mcp-handler",
  });

  const spanProcessors = [
    euSpanProcessor,
    usSpanProcessor,
    jpSpanProcessor,
    internalSpanProcessor,
    ...(hasDedicatedDocsMcpProject
      ? [
          new LangfuseSpanProcessor({
            publicKey: process.env.DOCS_MCP_LANGFUSE_PUBLIC_KEY,
            secretKey: process.env.DOCS_MCP_LANGFUSE_SECRET_KEY,
            baseUrl: process.env.DOCS_MCP_LANGFUSE_BASE_URL,
            additionalHeaders: realtimeIngestionHeaders,
            shouldExportSpan: shouldExportDocsMcpSpan,
          }),
        ]
      : []),
  ];

  const tracerProvider = new NodeTracerProvider({
    // The renaming processor must run before the exporters see the span.
    spanProcessors: [new AiSdkSpanProcessor(), ...spanProcessors],
  });

  tracerProvider.register();

  registerTelemetry(new LangfuseVercelAiSdkIntegration());

  return spanProcessors;
}

// Next.js can evaluate this module separately for startup and API routes.
// Reuse both the telemetry registration and the exporters that flush() drains.
const tracingGlobal = globalThis as typeof globalThis & {
  langfuseDocsSpanProcessors?: LangfuseSpanProcessor[];
};
const spanProcessors = (tracingGlobal.langfuseDocsSpanProcessors ??=
  initializeTracing());

export const flush = async () => {
  const results = await Promise.allSettled(
    spanProcessors.map((p) => p.forceFlush()),
  );

  if (results.some((result) => result.status === "rejected")) {
    console.warn("Failed to flush one or more Langfuse span processors");
  }
};
