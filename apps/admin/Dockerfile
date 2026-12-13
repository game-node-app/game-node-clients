# Bun only: it installs, builds and serves. `node` in these images is Bun's shim.
FROM oven/bun:1.4.5-alpine AS base
ENV CI=true

FROM base AS pruner
WORKDIR /app

COPY . .

RUN bunx turbo@2.11.11 --skip-infer prune admin --docker

# Stage 2: Installer
FROM base AS installer
WORKDIR /app
COPY --from=pruner /app/out/json/ .

RUN bun install --frozen-lockfile --ignore-scripts

FROM base AS builder
WORKDIR /app
COPY --from=installer /app/ ./
COPY --from=pruner /app/out/full/ .

COPY apps/admin/.env.production ./apps/admin/.env.production

RUN bun run turbo run build --filter=admin

FROM base AS runner
# Don't run production as root for security reasons
USER bun

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=bun:bun /app/apps/admin/.next/standalone ./
COPY --from=builder --chown=bun:bun /app/apps/admin/.next/static ./apps/admin/.next/static
COPY --from=builder --chown=bun:bun /app/apps/admin/public ./apps/admin/public

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NODE_ENV=production

CMD ["bun", "apps/admin/server.js"]
