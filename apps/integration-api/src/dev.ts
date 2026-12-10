import { serve } from "@hono/node-server";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFile } from "./load-env";
import app from "./app";

loadEnvFile(join(dirname(fileURLToPath(import.meta.url)), "../.env"));

const port = Number(process.env.PORT ?? 3002);

if (!Number.isInteger(port) || port <= 0) {
  throw new Error("PORT must be a positive integer");
}

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Integration API listening on http://localhost:${info.port}`);
  },
);
