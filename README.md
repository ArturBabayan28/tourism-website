# Armenia tourism website

A catalog of places to visit in Armenia, for visitors who arrive and find too many separate offers. The working title is not the final product name.

The site is not finished. Search, the place list, the map, accounts, and the database are still ahead. What runs today is the website, the API, and a check that the website can reach the API.

The history of why the project is shaped this way is in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). New decisions go there.

## How the pieces connect

The browser talks only to the Nuxt website. The website talks to the Hono API. Only the API will open a connection to PostgreSQL. That database is not connected yet, because the library that will define tables and migrations is still undecided.

```mermaid
flowchart LR
  visitor[Visitor] --> web[Nuxt website]
  web --> api[Hono API]
  api -.-> db[(PostgreSQL, not connected yet)]
```

Both programs live in this repository and deploy as separate services. The website is `apps/web`. The API is `apps/api`.

## Run locally

Install [pnpm 12](https://pnpm.io/installation) and a Node.js version Nuxt 4.7 accepts: `22.22.3` or newer on the 22 line, `24.15.0` or newer on the 24 line, or 26 and above. This repo pins pnpm `12.23.0` in the root `package.json`. The first run used Node.js 24.11.0. Install warned, and the dev server still started. Use a version inside Nuxt's range when you can.

```sh
pnpm install
pnpm dev
```

- Website: http://localhost:3000
- API: http://localhost:3001/health

The home page should say that the website can reach the API.

Copy the example env files if you need to change the defaults. The defaults already match the ports above, so a first run does not need them.

```sh
# apps/web/.env
NUXT_PUBLIC_API_BASE=http://localhost:3001

# apps/api/.env
ALLOWED_ORIGIN=http://localhost:3000
PORT=3001
```

Nuxt reads `apps/web/.env`. The API reads `ALLOWED_ORIGIN` and `PORT` from the process environment. Nothing in the repo loads a root `.env`.

## Deploy target

Vercel, as two projects from this one repository:

- Website root directory: `apps/web`
- API root directory: `apps/api`

The API entry Vercel should pick up is `apps/api/src/index.ts`, which default-exports the Hono app. Local development uses `apps/api/src/dev.ts` and does not require the Vercel CLI. Deployment itself is not set up yet.

## What is still open

- Product name
- How places are written and stored
- Which library talks to PostgreSQL, and where that database is hosted
- How visitors sign in
- Which map the list/map switch will use
- Visual design
- License
