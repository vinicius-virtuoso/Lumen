# Build context is the repository root:  docker build -f apps/api/Dockerfile -t lumen-api .
FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /repo

# The manifests of every workspace member keep the lockfile valid while only the API's dependencies are installed.
FROM base AS manifests
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM manifests AS build
RUN pnpm install --frozen-lockfile --filter @lumen/api...
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @lumen/shared build && pnpm --filter @lumen/api build

FROM manifests AS runtime
ENV NODE_ENV=production
RUN pnpm install --frozen-lockfile --prod --filter @lumen/api...
COPY --from=build /repo/packages/shared/dist packages/shared/dist
COPY --from=build /repo/apps/api/dist apps/api/dist
COPY apps/api/drizzle apps/api/drizzle
USER node
WORKDIR /repo/apps/api
EXPOSE 3001
# Migrations run on every start (they are idempotent), then the server listens on $PORT (Render sets it) or 3001.
CMD ["sh", "-c", "node dist/db/migrate.js && node dist/main.js"]
