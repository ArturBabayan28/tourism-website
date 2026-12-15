# docker build -f apps/web/Dockerfile -t tourism-web .
FROM node:22.22.3-bookworm-slim AS build

ENV PNPM_HOME="/pnpm"
ENV PATH="${PNPM_HOME}:${PATH}"

RUN corepack enable && corepack prepare pnpm@12.23.0 --activate

WORKDIR /repo

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/integration-api/package.json apps/integration-api/package.json
COPY packages/places/package.json packages/places/package.json
COPY packages/armenia-regions/package.json packages/armenia-regions/package.json

RUN pnpm install --frozen-lockfile --filter "@tourism/web..."

COPY apps/web apps/web
COPY packages/places packages/places
COPY packages/armenia-regions packages/armenia-regions

RUN pnpm --filter @tourism/web build

FROM node:22.22.3-bookworm-slim

WORKDIR /app

ENV HOST=0.0.0.0
ENV NITRO_HOST=0.0.0.0
ENV PORT=3000
ENV NODE_ENV=production

COPY --from=build /repo/apps/web/.output ./

EXPOSE 3000

CMD ["node", "server/index.mjs"]
