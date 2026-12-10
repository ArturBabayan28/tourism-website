# Development log

This file is the history of the project. Each dated section records what was decided, why, and what was left open. The README is the short guide for running the repo. When a later step changes a decision, add a new section. Do not rewrite an old section to hide what we used to think.

## 2026-11-28 — Product, boundaries, and the first runnable skeleton

The repository started empty apart from a one-line README. No framework, database, or auth choice existed yet. The questions below were answered before application code was written.

### What the site is for

Tourists arrive in Armenia and face a lot of separate offers, so it is hard to find places to visit. This site collects those places in one catalog. It is a portfolio project, so the repository will be public on GitHub, and it still has to become a finished product rather than a demo with fake screens.

The first version is in English only. Armenian and Russian were considered and postponed. Extra languages are extra content, not a switch.

A visitor in the first version will browse, search, and filter places, and will switch between a list and a map. An account will add three personal features: a wishlist of places they want to visit, a record of places they have already visited, and a planned trip, which is an ordered list of places. Reviews and booking are not part of this version.

### Decisions

#### Nuxt for the website

The site is a Vue, TypeScript, and Tailwind project. Vue on its own does not say how public pages are rendered. A tourism catalog is mostly public pages that people find from search and share as links, so those pages should be rendered on the server.

Nuxt does that, and Vercel hosts it as a first-class framework. A Vite single-page app was the other option. It was set aside because the first render would happen in the browser, which is a weaker default for a public catalog.

Tailwind is installed the way the current Tailwind docs describe for Nuxt: the `@tailwindcss/vite` plugin, and `@import "tailwindcss"` in `apps/web/app/assets/css/main.css`. That is the Tailwind 4 setup (4.3.5 at the time of this step). The older `@nuxtjs/tailwindcss` module was not used. It belongs to the Tailwind 3-era Nuxt install and is the wrong path for Tailwind 4.

No component library was added. The visual design is not decided, and a library would choose a look before that conversation.

#### One GitHub repository, two programs

The original note called this a monorepo. That was then questioned: the website, the backend, and the database should be separate and should connect in a secure way.

"Separate database" does not mean a third codebase. PostgreSQL is its own server. The website never opens it and never receives the connection string. Only the backend will connect, with a credential that stays on the server.

The website and the backend are still two programs. They live in one public repository so the portfolio has one link and one history, and they deploy as separate services. Two GitHub repositories were the alternative. One repository was chosen.

pnpm workspaces are the tool that makes that repository a workspace. The root `package.json` pins `packageManager` to pnpm 12.23.0, and `pnpm-workspace.yaml` includes `apps/*`. npm and yarn workspaces would also have expressed two packages. pnpm was chosen because it is strict about dependencies and is a normal fit for a JavaScript workspace that Vercel can detect from the lockfile.

pnpm 12 does not run a dependency's install scripts unless they are approved. The first install stopped on esbuild, which `tsx` uses to run the API's TypeScript. `allowBuilds.esbuild` was set to true in `pnpm-workspace.yaml` so that one script can run. No other install scripts were approved.

There is no `packages/` directory yet. A shared package is worth adding when the website and the API need the same types. An empty package would have nothing to do.

The package names are `@tourism/web` and `@tourism/api`. "Tourism" is a stand-in until the product has a name.

#### Hono for the API

The backend has to be a separate program the website calls over HTTPS in production. It also has to be able to deploy on Vercel, which was the chosen host.

Hono is a small TypeScript HTTP framework. Vercel runs a Hono app from a default export in `src/index.ts`, with no adapter package. NestJS was the structured alternative. It was set aside because a long-running Nest server usually needs its own host, while this API is meant to deploy on Vercel beside the website.

Locally, the same Hono app is started with `@hono/node-server` from `apps/api/src/dev.ts`. `vercel dev` would boot the API the way production does, and it also requires the Vercel CLI and a linked project. The Node server does not. Production keeps using the default export in `src/index.ts`. The dev file is only the local script.

The API listens on port 3001. The website listens on port 3000. Those defaults live in the scripts and in code so the first run does not need env files.

#### The website may call the API. It may not call PostgreSQL

`apps/web` has no database driver. Its only configured address is `NUXT_PUBLIC_API_BASE`, which defaults to `http://localhost:3001`. The `NUXT_PUBLIC_` prefix is deliberate: this address is not a secret. The browser is allowed to know where the API is.

The API allows browser calls only from `ALLOWED_ORIGIN`, which defaults to `http://localhost:3000`. Any other browser origin is refused. Requests that carry no `Origin` header, including the Nuxt server calling the API during server-side rendering, are not browser calls and are not blocked by that check.

No `DATABASE_URL` exists yet. Adding one before choosing the database library would pretend that a decision has been made.

#### TypeScript 5.9 on the API, not TypeScript 7

TypeScript 7.0.2 was the latest release on this date. The API pins TypeScript 5.9.3, the last 5.x release. Nuxt 4.7 and the Vue tooling around it are still on the TypeScript 5 line. Jumping the API to TypeScript 7 in the first skeleton would risk a split toolchain for no product gain. This can be revisited when the Nuxt side supports TypeScript 7.

Node.js 22 or newer is required by this repo. Nuxt 4.7 is stricter: it asks for `^22.22.3`, `^24.15.0`, or `>=26`. The machine used for this step ran Node.js 24.11.0, so install printed an unsupported-engine warning. The dev server still started on that version. A later machine should use a Node version inside Nuxt's range so the warning goes away.

#### What this skeleton actually does

`pnpm dev` starts both programs. The home page renders one explanation and asks the API for `GET /health`. The health response is `{ "ok": true, "service": "api" }`. It includes no configuration and no secrets. The page reports whether that call succeeded.

That is the whole product surface so far. There are no places, no accounts, and no map.

### Left open on purpose

These were discussed and explicitly postponed. They are not silent gaps.

| Topic | What we know | What is not decided |
| --- | --- | --- |
| Place content | The catalog is the product. | Who writes places, and how a place is saved. Discuss this before any place data or table design. |
| Database access | PostgreSQL, reached only by the API. | Drizzle, Prisma, Kysely, TypeORM, or another library. Also where the database is hosted, and how migrations are stored. |
| Sign-in | Accounts are required for the wishlist, visited places, and a planned trip. | Email and password, Google, magic link, or another method. |
| Map | The list and the map are both first-version views, and the visitor can switch. | OpenStreetMap, Mapbox, or Google Maps. The question was unclear and was deferred. OpenStreetMap needs no account. Mapbox and Google Maps need an account and a key. |
| Deploy | Vercel, two projects, root directories `apps/web` and `apps/api`. | The projects are not created. No production database is provisioned. |
| Name, look, license | The repo is public portfolio work. | Product name, visual design, and license. |

### Steps taken

1. Confirmed the repository contained only `# tourism-website` in `README.md`.
2. Settled the product boundaries and the two-program layout through questions, before files were added.
3. Added the pnpm workspace, `apps/web` (Nuxt 4.7, Vue, Tailwind 4), and `apps/api` (Hono, local Node server).
4. Pointed the home page at the API health check.
5. Wrote this log and replaced the one-line README.
6. Installed dependencies and started both programs. `GET /health` returned `{ "ok": true, "service": "api" }`. The home page at `http://localhost:3000` rendered and reported that the website can reach the API. A browser request from `http://localhost:3000` received `Access-Control-Allow-Origin: http://localhost:3000`. A request from `http://evil.test` received no allow header. The API still answers that second request; the browser is what refuses to expose it to the page.
7. Nuxt printed a dev warning: `css.devSourcemap` is deprecated in favor of `dev.sourcemap.css`. That option is not set in our config, so it was left alone.

Versions below are the ranges requested in `package.json` at the time of the scaffold. The lockfile is the exact set that was installed.

- Nuxt 4.7
- Vue 3.5
- Vue Router 5.5, because Nuxt 4.7 depends on Vue Router 5
- Tailwind CSS 4.3 and `@tailwindcss/vite` 4.3
- Hono 4.13
- `@hono/node-server` 2.1
- TypeScript 5.9 on the API
- tsx 4.23, to run the API's TypeScript directly in development

## 2026-11-28 — Business logic is functional

Business logic follows a functional style, recorded in `.cursor/rules/business-logic-functional.mdc`. The rule applies in every chat. Its text limits it to business logic. Route handlers, Vue components, configuration, and other framework wiring stay as those tools require.

A business function is pure: the same arguments always return the same result. It does not read a database, the clock, random values, or other hidden state. A function does one job. A file also does one job, and it may contain several functions when every one of them serves that same job. A function that serves a different job belongs in another file. A pure function is left behind only when the language or the host makes it impossible. That impure step stays at the edge, and the decision stays in a pure function.

The rule is a standing constraint, so it is a Cursor rule rather than a skill. No test runner was chosen with it. Unit tests for new pure functions were discussed and are not part of this rule.

## 2026-11-28 — Complexity stays at 10 or below

Cyclomatic complexity and cognitive complexity each stay at 10 or below, recorded in `.cursor/rules/complexity-limit.mdc`. The rule applies in every chat. A function at 11 or higher is refactored before the change is finished.

Cyclomatic complexity counts independent paths. Cognitive complexity counts those branches and weighs nested ones more heavily. The extra work is extracted into another function. That function stays in the same file when it serves the same job, which matches the business-logic rule. It moves to another file when it serves a different job.

No linter measures these numbers yet. The limit is a writing rule, not an automated check.

## 2026-11-28 — Jest tests for new pure functions

Every new pure function gets a Jest unit test in the same change. This is recorded in `.cursor/rules/pure-function-tests.mdc` and applies in every chat. It is a rule because it has to hold without being named. Jest and the test shape are short, so they stay in the rule. A skill would be a longer procedure, and this does not need one.

Each test follows Arrange, Act, Assert. Arrange builds the arguments. Act calls the function once. Assert checks the returned value. The test file sits beside the source file and ends in `.test.ts`.

Jest is not installed yet. There is no pure function in the repo to test. The runner will be added with the first pure function.

## 2026-11-28 — Unit tests live in one folder

The test location changed. Tests do not sit beside the source file. Every unit test lives under the root `unittests` folder. The test file repeats the source path and keeps the source file name, with `.test.ts` on the end. `apps/api/src/opening-hours.ts` is tested by `unittests/apps/api/src/opening-hours.test.ts`. One source file has one test file. The folder exists so that path is part of the repo. Jest is still not installed.

## 2026-11-28 — Home page is a map of Armenia

The home page shows Armenia before any sign-in. Sign-in stays postponed. The reference view is the Google Maps link for Armenia, centered near 40.07°N, 45.04°E. That link fixes the place and the framing. It is not the map we ship.

Google Maps was not embedded. A public repository would need an API key and a billing account, and those tiles cannot be restyled so the page is white and the country is light blue. The page background is white (`#fff`). The country fill is light blue (`#B7DFF6`) with a slightly deeper blue edge (`#7EBFEC`).

The shape is the simplified ADM0 boundary from geoBoundaries, licensed CC BY 2.5, with Wikimedia as the upstream source. The file is `apps/web/app/assets/armenia.json`. Leaflet draws it in `apps/web/app/components/ArmeniaMap.client.vue` and frames the country with `fitBounds`. There are no base-map tiles, so the area around the country stays white. No places are on the map yet. The API health check is no longer on the home page. The API itself is unchanged.

## 2026-11-28 — The home map is tilted and split into regions

The country outline was replaced by the 11 first-level regions, including Yerevan. The file is `apps/web/app/assets/armenia-regions.json`, the simplified ADM1 boundary from the same geoBoundaries source. Each region keeps a light blue fill, with a deeper blue edge so the pieces stay separate. A hovered or tapped region is named at the top of the page.

The surface stays flat. MapLibre draws it at a fixed 50° pitch, north up, so the near edge is closer to the person looking at the screen. Leaflet was removed because a CSS tilt would move the picture without moving the touch points, which breaks dragging on a phone. Pitch and rotation are locked. Pan, scroll-wheel zoom, and pinch zoom remain.

Zoom-out stops at the zoom that fits all of Armenia. Zoom-in stops at the zoom that fits the median region, so the closest view is about one region and not a neighborhood inside it. Both limits are recalculated from the current screen width, and the inset is smaller below 640px, so a phone and a desktop follow the same rule. The pure parts of that calculation live in `apps/web/app/map/view-limits.ts`. That is the first pure function in the repo, so Jest is installed in the website package and the tests live at `unittests/apps/web/app/map/view-limits.test.ts`.

## 2026-11-28 — The regional map stays on screen on a phone

A tall phone was clipping Armenia into the lower part of the screen when the camera was also locked inside a bounding box. That lock is gone. The zoom limits still stop the view: zoom-out at the whole country, zoom-in at the median region. Below 640px the pitch is 42° instead of 50°, and the inset is smaller, so the tilted country fits the width and stays fully visible. A desktop keeps the 50° pitch. Resizing recalculates the limits and the tilt without jumping back to the country if the person has already zoomed in.

## 2026-12-06 — Lake Sevan is separate, and the map does not pan

Lake Sevan is drawn in grey on top of Gegharkunik. The outline is the Natural Earth 1:10m lakes shape, which is public domain, saved at `apps/web/app/assets/lake-sevan.json`. Hovering or tapping it shows the name Lake Sevan.

Dragging, arrow keys, and double-click no longer move the map left, right, up, or down. Zoom still stops at the whole country and at about one region, and the zoom stays centered on Armenia, including a pinch on a phone.

## 2026-12-10 — OpenTripMap places for the current map view

Places come from the OpenTripMap API. The docs are at https://dev.opentripmap.org/docs and the OpenAPI file is https://dev.opentripmap.org/openapi.en.json. There is no country filter. A place list is a bounding box or a circle. This version uses the box of whatever the map is showing, because zoom changes that rectangle and the map does not pan. The category is `interesting_places`, every popularity rating is included, the format is JSON, and one response is capped at 500 places. OpenTripMap's example pages with `offset`, but `offset` is not a parameter in the OpenAPI spec, so a wider view can omit places past that cap. The panel says so when the list length is 500. The box is the screen rectangle, so it can include places just outside Armenia.

The list call returns an id, a name, categories, and a point. Description and image are a second call, `GET /0.1/en/places/xid/{xid}`, and that call runs only after a visitor selects a place. Language is `en`. The free plan used here is non-commercial, 5,000 requests per day, and 10 requests per second. Each view change and each selected place spends one request. Nothing is stored. OpenTripMap allows caching, and this version does not use that yet. The data is under the Open Database License. The map attribution and the place panel both credit OpenTripMap.

### Who calls whom

The website still talks only to the main API. A third program, `apps/integration-api`, is the only code that calls `https://api.opentripmap.com`. The main API forwards `GET /places` and `GET /places/:xid` to it. The key is the query parameter `apikey`. It is read from `OPENTRIPMAP_API_KEY` on the integration API. Local development loads `apps/integration-api/.env` for that process. The file is not committed. A missing key does not stop the process. The places request answers 500 with `OPENTRIPMAP_API_KEY is not set`, and the panel shows that text. The main API defaults `INTEGRATION_API_BASE` to `http://localhost:3002`.

The shared fields live in `packages/places`: `id`, `name`, `kinds`, `longitude`, `latitude`, and, for one place, `description`, `imageUrl`, and `wikipediaUrl`. The integration API translates OpenTripMap JSON into those fields. A place with no name is left out. A Wikipedia or image address is kept only when it is `http` or `https`. The website checks the same shape before drawing. The main API does not open the body. It forwards the status and the JSON.

`pnpm dev` starts all three programs. The integration API listens on port 3002. Its Vercel entry is `apps/integration-api/src/index.ts`. That entry does not read a `.env` file. The host has to provide `OPENTRIPMAP_API_KEY`.

### What the page does

The home page is still the tilted regional map. Points for the current view are drawn on it. A panel lists the names. On a wide screen the panel floats at the top right. On a narrow screen it sits under the map, so the country stays fully in view. Choosing a name or a point loads that place and shows the description, the image when there is one, and a Wikipedia link when the address is usable. Zoom and resize ask for the new rectangle. The same rounded rectangle does not ask twice. The pure parts of the box, the OpenTripMap translation, the map query, and the response check have Jest tests under `unittests`.

### Left open

Places are still not written to PostgreSQL. The database library is still undecided. Search, filters beyond this OpenTripMap request, accounts, and deployment are unchanged. A shared package now exists for the place fields. Further shared behavior can go there when a second runtime caller needs it.

## 2026-12-10 — Places outside Armenia are not requested

OpenTripMap has no country filter. A rectangle around the map still covers a strip of neighboring countries. The website now intersects that rectangle with the bounds of the regional outline before it calls the API. When the view misses Armenia, it does not call. Points that come back inside the rectangle but outside the outline are dropped, using the same region shapes the map draws. A place in a hole of one region is kept when another region covers it. The third-party call is still a rectangle, because that is the shape OpenTripMap accepts, so the outline check is what removes the border strip.

## 2026-12-10 — The phone layout keeps the map and a usable list

On a narrow screen the place list stays under the map, at 42% of the screen height, and shorter in landscape so the country still has room. Rows and the close control are at least 44px tall. Choosing a place scrolls the list back to the description. The page uses the full screen including the safe area around a notch, and the zoom buttons sit clear of that inset. A wide screen keeps the list as a panel at the top right.

## 2026-12-10 — Pan only inside the zoomed-out view

Dragging stays off while the map shows all of Armenia. After zooming in, dragging moves the view left, right, up, and down. The movement stops at the rectangle that was on screen at the fullest zoom-out, including the tilt of that frame. Rotation stays locked. Arrow keys stay off. A resize recalculates that rectangle from the new screen size.

## 2026-12-10 — Closest zoom stays wider than one region

Zoom-in used to stop when the view fit the median region. That frame was too close. The closest zoom is now halfway from the whole-country zoom toward that region zoom, so the tightest view still shows more than one region. Zoom-out is unchanged: it still stops at the whole country.
