![Home page of the Armenia map](docs/images/home.png)

# Armenia tourism website

A catalog of places to visit in Armenia, for visitors who arrive and find too many separate offers. The working title is not the final product name.

The site is not finished. Search, accounts, and the database are still ahead. What runs today is the website, the API, and an integration API that reads places from OpenTripMap for the map currently on screen.

## Aim

I am using this repository to put software engineering, quality assurance, DevOps, and product ownership to work in one place, and to take a project from the idea through to something that runs. A catalog that is actually useful to visitors in Armenia is part of that. Showing the work is the priority.

OpenTripMap is called for the places on the current map, and the response is not saved. That is deliberate. The live call is the part I want this stage to demonstrate.

The history of why the project is shaped this way is in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). New decisions go there.

## How the pieces connect

The browser talks only to the Nuxt website. The website talks to the Hono API. The API talks to the integration API, which is the only program that calls OpenTripMap. The API keeps the places that fall inside Armenia and returns that list to the website. Only the main API will open a connection to PostgreSQL. That database is not connected yet, because the library that will define tables and migrations is still undecided. OpenTripMap places are not stored. Each map view asks for them again, for the reason in [Aim](#aim).

```mermaid
flowchart LR
  visitor[Visitor] --> web[Nuxt website]
  web --> api[Hono API]
  api --> integration[Integration API]
  integration --> opentripmap[OpenTripMap]
  api -.-> db[(PostgreSQL, not connected yet)]
```

The three programs live in this repository and deploy as separate services. The website is `apps/web`. The API is `apps/api`. The integration API is `apps/integration-api`. The place fields they share are `packages/places`.

## Run locally

Install [pnpm 12](https://pnpm.io/installation) and a Node.js version Nuxt 4.7 accepts: `22.22.3` or newer on the 22 line, `24.15.0` or newer on the 24 line, or 26 and above. This repo pins pnpm `12.23.0` in the root `package.json`. The first run used Node.js 24.11.0. Install warned, and the dev server still started. Use a version inside Nuxt's range when you can.

```sh
pnpm install
pnpm dev
```

- Website: http://localhost:3000
- API: http://localhost:3001/health
- Integration API: http://localhost:3002/health

The home page should say that the website can reach the API.

Copy the example env files if you need to change the defaults. The defaults already match the ports above, so a first run does not need them.

```sh
# apps/web/.env
NUXT_PUBLIC_API_BASE=http://localhost:3001

# apps/api/.env
ALLOWED_ORIGIN=http://localhost:3000
PORT=3001
INTEGRATION_API_BASE=http://localhost:3002

# apps/integration-api/.env
OPENTRIPMAP_API_KEY=
PORT=3002
```

Nuxt reads `apps/web/.env`. The main API reads `ALLOWED_ORIGIN`, `PORT`, and `INTEGRATION_API_BASE` from the process environment. The integration API's local process reads `apps/integration-api/.env`, including `OPENTRIPMAP_API_KEY`. Nothing in the repo loads a root `.env`. The places list stays empty until that key is set. Get the key from an OpenTripMap account at https://dev.opentripmap.org and do not commit it.

## Run with Docker

`pnpm dev` stays the local path. Compose starts the same three programs from their images, plus an empty PostgreSQL. The API does not connect to that database yet.

```sh
docker compose up --build
```

- Website: http://localhost:3000
- API: http://localhost:3001/health
- Integration API: http://localhost:3002/health
- PostgreSQL: `localhost:5432`, database `tourism`, user `tourism`, password `tourism`

The browser still calls the API at `http://localhost:3001`. Inside Compose, the API calls the integration API at `http://integration-api:3002`. If `apps/integration-api/.env` exists, Compose passes `OPENTRIPMAP_API_KEY` into the integration container. The password above is only for this local database.

## Deploy target

Vercel, as two projects from this one repository:

- Website root directory: `apps/web`
- API root directory: `apps/api`
- Integration API root directory: `apps/integration-api`

The API entry Vercel should pick up is `apps/api/src/index.ts`, which default-exports the Hono app. The integration API entry is `apps/integration-api/src/index.ts`. Local development uses each package's `src/dev.ts` and does not require the Vercel CLI. Deployment itself is not set up yet. On Vercel, set `OPENTRIPMAP_API_KEY` on the integration project and `INTEGRATION_API_BASE` on the API project.

## What is still open

- Product name
- How the project's own records are stored. OpenTripMap places stay a live call and are not saved
- Which library talks to PostgreSQL, and where that database is hosted
- How visitors sign in
- Which map the list/map switch will use
- Visual design
