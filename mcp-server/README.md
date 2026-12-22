# Self-hosted Langfuse Docs MCP

The tools of `https://langfuse.com/api/mcp` in a container, with the docs Markdown, `llms.txt` and a search index built in. It makes no network calls at runtime, so self-hosted and air-gapped Langfuse deployments can point the in-app agent at it.

## How it relates to the hosted server

Both deployments register their tools through `lib/docs-mcp-server.ts`, so names, schemas, descriptions and results cannot drift apart. Only the backends differ:

|                       | Hosted (`lib/mcp-handler.ts`)            | Self-hosted (`mcp-server/`)         |
| --------------------- | ---------------------------------------- | ----------------------------------- |
| `getLangfuseDocsPage` | fetches `https://langfuse.com/<path>.md` | reads `bundle/pages.json.gz`        |
| `getLangfuseOverview` | fetches `https://langfuse.com/llms.txt`  | reads `bundle/llms.txt`             |
| `searchLangfuseDocs`  | Inkeep                                   | full-text index (`search-index.ts`) |
| `submitFeedback`      | Slack                                    | not offered                         |
| Skills, telemetry     | bundled skills, PostHog                  | none                                |

The bundled Markdown is produced by the same `scripts/copy_md_sources.js` that serves the `.md` pages on langfuse.com. Page URLs in results point at langfuse.com (`DOCS_PUBLIC_BASE_URL`). With `DOCS_PUBLIC_LINKS=false`, results, pages and `llms.txt` carry docs paths (`/docs/...`) instead of langfuse.com links.

## Build and run

```bash
docker build -f mcp-server/Dockerfile --build-arg DOCS_COMMIT=$(git rev-parse HEAD) -t langfuse/docs-mcp .
docker run --rm -p 3040:3040 langfuse/docs-mcp
node mcp-server/smoke-test.mjs http://localhost:3040
```

The MCP endpoint is `http://<host>:3040/api/mcp`; `/healthz` returns the bundle manifest.

Without Docker: `pnpm build:mcp-bundle`, then `node mcp-server/dist/server.mjs`.

| Env                    | Default                      |                                             |
| ---------------------- | ---------------------------- | ------------------------------------------- |
| `PORT`                 | `3040`                       | Listen port                                 |
| `HOST`                 | `0.0.0.0`                    | Listen address                              |
| `DOCS_MCP_BUNDLE_DIR`  | `bundle/` next to the server | Bundle location                             |
| `DOCS_PUBLIC_BASE_URL` | `https://langfuse.com`       | Origin of page URLs in results              |
| `DOCS_PUBLIC_LINKS`    | `true`                       | `false` returns docs paths instead of links |

## Tests

`pnpm test:mcp` runs `scripts/mcp.test.mjs` (hosted route) and `mcp-server/mcp-server.test.mjs`, which also checks that the self-hosted `tools/list` equals the hosted one minus `submitFeedback`.
