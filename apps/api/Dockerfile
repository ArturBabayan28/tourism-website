# docker build -f apps/api/Dockerfile -t tourism-api .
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

RUN pnpm install --frozen-lockfile --filter "@tourism/api..."

COPY apps/api apps/api
COPY packages/places packages/places
COPY packages/armenia-regions packages/armenia-regions

ENV PORT=3001

EXPOSE 3001

CMD ["pnpm", "--filter", "@tourism/api", "start"]
