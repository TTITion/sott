# syntax=docker/dockerfile:1

FROM --platform=$BUILDPLATFORM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build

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

# The bundled server only imports bcryptjs and better-sqlite3 at runtime.
# Install those production dependencies for the target platform in a separate
# stage so the final image carries neither pnpm nor the Astro/Vite toolchain.
FROM --platform=$TARGETPLATFORM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS prod-deps

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g pnpm@10.18.0 \
  && pnpm install --prod --frozen-lockfile --ignore-scripts \
  && ARCH="$(node -p 'process.arch')" \
  && find node_modules -path '*better-sqlite3/prebuilds/*' -type f ! -name "linuxmusl-${ARCH}.node" -delete \
  && find node_modules -type d \( -path '*better-sqlite3/deps' -o -path '*better-sqlite3/src' \) -prune -exec rm -rf {} + \
  && rm -rf /root/.local/share/pnpm /root/.cache

FROM --platform=$TARGETPLATFORM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV DATA_DIR=/app/data
ENV HOST=0.0.0.0
ENV PORT=8080
ENV TZ=Asia/Shanghai
ENV LOG_LEVEL=info
ENV LOG_FORMAT=pretty
# Force ANSI colour on stdout even when not a TTY (docker logs).
ENV LOG_COLOR=always
ENV LOG_DIR=/app/logs
ENV LOG_MAX_SIZE=10m
ENV LOG_MAX_TOTAL_SIZE=50m

RUN apk add --no-cache tzdata \
  && addgroup -S -g 1001 nodejs \
  && adduser -S -u 1001 -G nodejs rainzen \
  && mkdir -p /app/data /app/logs /app/node_modules/.astro/sessions /app/src/lib/server \
  && chown -R rainzen:nodejs /app/data /app/logs /app/node_modules /app/src

COPY --from=prod-deps --chown=rainzen:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=rainzen:nodejs /app/dist ./dist
COPY --from=build --chown=rainzen:nodejs /app/scripts/backup-db.mjs /app/scripts/migrate-wheesys-db.mjs /app/scripts/reset-password.mjs ./scripts/
COPY --from=build --chown=rainzen:nodejs /app/server.mjs ./server.mjs
COPY --from=build --chown=rainzen:nodejs /app/src/data/sound-ids.ts ./src/data/sound-ids.ts
COPY --from=build --chown=rainzen:nodejs /app/src/lib/server/logging.js ./src/lib/server/logging.js

USER rainzen

EXPOSE 8080
VOLUME ["/app/data", "/app/logs"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "./server.mjs"]
