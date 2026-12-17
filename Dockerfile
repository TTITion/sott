# syntax=docker/dockerfile:1

FROM --platform=$BUILDPLATFORM node:24-alpine AS build

WORKDIR /app

ARG SITE_URL=http://localhost:8080
ARG PUBLIC_REPO_URL=
ENV SITE_URL=$SITE_URL
ENV PUBLIC_REPO_URL=$PUBLIC_REPO_URL
ENV HUSKY=0

RUN npm install -g pnpm@10.18.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

FROM node:24-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV DATA_DIR=/app/data
ENV HOST=0.0.0.0
ENV PORT=8080

RUN npm install -g pnpm@10.18.0 \
  && addgroup -S -g 1001 nodejs \
  && adduser -S -u 1001 -G nodejs stillgrove

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile --ignore-scripts \
  && pnpm store prune

COPY --from=build /app/dist ./dist
COPY scripts ./scripts
COPY src/data/sound-ids.ts ./src/data/sound-ids.ts

RUN mkdir -p /app/data && chown -R stillgrove:nodejs /app

USER stillgrove

EXPOSE 8080
VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "./dist/server/entry.mjs"]
