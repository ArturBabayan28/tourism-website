import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import { forwardIntegration } from "./integration-proxy";
import { listPlacesInArmenia } from "./places-in-armenia";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: (origin) => {
      const allowed = process.env.ALLOWED_ORIGIN ?? "http://localhost:3000";
      return origin === allowed ? allowed : null;
    },
  }),
);

app.get("/", (c) => {
  return c.json({ service: "api", health: "/health" });
});

app.get("/health", (c) => {
  return c.json({ ok: true, service: "api" });
});

app.get("/places", async (c) => {
  const result = await listPlacesInArmenia(
    {
      lon_min: c.req.query("lon_min"),
      lon_max: c.req.query("lon_max"),
      lat_min: c.req.query("lat_min"),
      lat_max: c.req.query("lat_max"),
    },
    forwardIntegration,
  );
  return jsonResponse(c, result.status, result.body);
});

app.get("/places/:xid", async (c) => {
  const result = await forwardIntegration(`/places/${encodeURIComponent(c.req.param("xid"))}`);
  return jsonResponse(c, result.status, result.body);
});

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function jsonResponse(c: Context, status: number, body: string) {
  if (status === 400) {
    return c.body(body, 400, JSON_HEADERS);
  }
  if (status === 404) {
    return c.body(body, 404, JSON_HEADERS);
  }
  if (status === 500) {
    return c.body(body, 500, JSON_HEADERS);
  }
  if (status === 502) {
    return c.body(body, 502, JSON_HEADERS);
  }
  if (status === 200) {
    return c.body(body, 200, JSON_HEADERS);
  }

  return c.body(JSON.stringify({ error: "Integration API is unavailable" }), 502, JSON_HEADERS);
}

export default app;
