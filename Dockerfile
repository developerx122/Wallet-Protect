# ═══════════════════════════════════════════════════════════════════
# 🛡️ WALLET PROTECT - DOCKERFILE
# ═══════════════════════════════════════════════════════════════════

# Stage 1: Builder
FROM node:20-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm prisma:generate
RUN pnpm build
RUN pnpm prune --prod

# Stage 2: Production
FROM node:20-alpine AS runner
WORKDIR /app

RUN apk update && apk upgrade && apk add --no-cache dumb-init
RUN addgroup --system --gid 1001 walletprotect && \
    adduser --system --uid 1001 walletprotect

COPY --from=builder --chown=walletprotect:walletprotect /app/dist ./dist
COPY --from=builder --chown=walletprotect:walletprotect /app/node_modules ./node_modules
COPY --from=builder --chown=walletprotect:walletprotect /app/package.json ./
COPY --from=builder --chown=walletprotect:walletprotect /app/prisma ./prisma
COPY --from=builder --chown=walletprotect:walletprotect /app/assets ./assets

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

USER walletprotect
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
