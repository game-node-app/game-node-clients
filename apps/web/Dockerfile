# Bun only: it installs, builds and serves. `node` in these images is Bun's shim.
# Debian (glibc), not Alpine: the type-aware Oxlint binary (tsgolint) is glibc-only,
# and the web build runs lint before `next build`.
FROM oven/bun:1.4.5-slim AS base
ENV CI=true

FROM base AS pruner
WORKDIR /app

COPY . .

RUN bunx turbo@2.11.11 --skip-infer prune web --docker

# Stage 2: Installer
FROM base AS installer
WORKDIR /app
COPY --from=pruner /app/out/json/ .

RUN bun install --frozen-lockfile --ignore-scripts

FROM base AS builder
WORKDIR /app
COPY --from=installer /app/ ./
COPY --from=pruner /app/out/full/ .

# NEXT_PUBLIC_* values are baked in at build time; APP_ENV picks the committed env file.
ARG APP_ENV=production
COPY apps/web/.env.${APP_ENV} ./apps/web/.env.production

RUN bun run turbo run build --filter=web

FROM base AS runner
# Don't run production as root for security reasons
USER bun

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=bun:bun /app/apps/web/.next/standalone ./
COPY --from=builder --chown=bun:bun /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=bun:bun /app/apps/web/public ./apps/web/public

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NODE_ENV=production

CMD ["bun", "apps/web/server.js"]
