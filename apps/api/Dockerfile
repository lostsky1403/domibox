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
USER domibox
EXPOSE 18083
CMD ["node", "dist/server.js"]
