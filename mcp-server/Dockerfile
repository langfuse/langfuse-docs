# Self-hosted Langfuse Docs MCP: the tools of https://langfuse.com/api/mcp with
# the docs Markdown, llms.txt and a search index baked in, so it runs without
# network access.
#
#   docker build -f mcp-server/Dockerfile --build-arg DOCS_COMMIT=$(git rev-parse HEAD) -t langfuse/docs-mcp .
#   docker run --rm -p 3040:3040 langfuse/docs-mcp
#
# MCP endpoint: http://localhost:3040/api/mcp, health: /healthz

# Build: generate the bundle and compile the server.
FROM node:24-alpine AS build
RUN npm install --global pnpm@12.8.1
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Lifecycle scripts set up the docs site; the bundle build needs none of them.
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts
COPY . .
ARG DOCS_COMMIT=""
RUN DOCS_COMMIT="$DOCS_COMMIT" node mcp-server/build-bundle.mjs

# Runtime: Alpine's Node package only (no npm, no yarn), as a non-root user.
FROM alpine:3.23
RUN apk add --no-cache nodejs && \
    addgroup -S -g 1001 docs-mcp && \
    adduser -S -D -H -u 1001 -G docs-mcp docs-mcp
WORKDIR /app
COPY --from=build /repo/mcp-server/dist/server.mjs ./dist/server.mjs
COPY --from=build /repo/mcp-server/bundle ./bundle
ENV NODE_ENV=production PORT=3040 DOCS_MCP_BUNDLE_DIR=/app/bundle
USER docs-mcp
EXPOSE 3040
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist/server.mjs"]
