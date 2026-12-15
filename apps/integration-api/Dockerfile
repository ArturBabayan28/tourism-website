# docker build -f apps/integration-api/Dockerfile -t tourism-integration-api .
FROM node:22.22.3-bookworm-slim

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

RUN pnpm install --frozen-lockfile --filter "@tourism/integration-api..."

COPY apps/integration-api apps/integration-api
COPY packages/places packages/places

ENV PORT=3002

EXPOSE 3002

CMD ["pnpm", "--filter", "@tourism/integration-api", "start"]
