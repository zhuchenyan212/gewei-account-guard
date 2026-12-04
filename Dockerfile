FROM node:18-alpine

WORKDIR /app

COPY mcp-server/server.mjs ./mcp-server/server.mjs
COPY skills/gewei-account-guard ./skills/gewei-account-guard

ENTRYPOINT ["node", "mcp-server/server.mjs"]
