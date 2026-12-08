# syntax=docker/dockerfile:1
# DomiBox API — Phase 1 MBX slice.
# Node 24 on Alpine (small image; the VPS disk is tight). No secrets baked in:
# all credentials arrive via environment at runtime (see .env.example).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S domibox && adduser -S domibox -G domibox
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# tsc does not copy non-TS assets: the migration SQL must be copied
# explicitly, or dist/db/migrate.js fails ENOENT at runtime.
COPY --from=build /app/src/db/migrations/0001_init.sql ./dist/db/0001_init.sql
COPY --from=build /app/src/db/migrations/0002_bot.sql ./dist/db/0002_bot.sql
COPY docker-entrypoint.sh ./docker-entrypoint.sh
USER domibox
EXPOSE 18083
# Entrypoint runs the idempotent migration, then execs the CMD.
ENTRYPOINT ["sh", "./docker-entrypoint.sh"]
CMD ["node", "dist/server.js"]
