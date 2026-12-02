const LANGFUSE_CLOUD_EU_HOST = ["https://", "cloud.langfuse.com"].join("");

export const MCP_SKILL_INSTALL_SNIPPET = [
  'export LANGFUSE_SECRET_KEY="sk-lf-..."',
  "# EU region",
  `export LANGFUSE_HOST="${LANGFUSE_CLOUD_EU_HOST}"`,
  "# US region: https://us.cloud.langfuse.com",
  "# Japan region: https://jp.cloud.langfuse.com",
  "# HIPAA region: https://hipaa.cloud.langfuse.com",
  "# Self-hosted: your deployment URL",
  "",
  'claude mcp add langfuse "$LANGFUSE_HOST/api/public/mcp" \\',
  '  --header "Authorization: Bearer $LANGFUSE_SECRET_KEY" \\',
  "  --transport http",
].join("\n");
