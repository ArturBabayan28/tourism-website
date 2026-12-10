import { Hono } from "hono";
import { parseBbox } from "./bbox";
import { isPlaceId } from "./place-id";
import { placeDetail, placeSummaries } from "./opentripmap-place";
import { OPENTRIPMAP_ORIGIN, placeDetailUrl, placeListUrl } from "./opentripmap-url";

const app = new Hono();

app.get("/", (c) => {
  return c.json({ service: "integration-api", health: "/health" });
});

app.get("/health", (c) => {
  return c.json({ ok: true, service: "integration-api" });
});

app.get("/places", async (c) => {
  const bbox = parseBbox({
    lon_min: c.req.query("lon_min"),
    lon_max: c.req.query("lon_max"),
    lat_min: c.req.query("lat_min"),
    lat_max: c.req.query("lat_max"),
  });
  if (!bbox) {
    return c.json({ error: "Invalid bounding box" }, 400);
  }

  const key = apiKey();
  if (!key) {
    return c.json({ error: "OPENTRIPMAP_API_KEY is not set" }, 500);
  }

  const result = await fetchOpenTripMap(placeListUrl(OPENTRIPMAP_ORIGIN, key, bbox));
  const places = result?.status === 200 ? placeSummaries(result.body) : null;
  if (!places) {
    return c.json({ error: "OpenTripMap request failed" }, 502);
  }

  return c.json({ places });
});

app.get("/places/:xid", async (c) => {
  const xid = c.req.param("xid");
  if (!isPlaceId(xid)) {
    return c.json({ error: "Invalid place id" }, 400);
  }

  const key = apiKey();
  if (!key) {
    return c.json({ error: "OPENTRIPMAP_API_KEY is not set" }, 500);
  }

  const result = await fetchOpenTripMap(placeDetailUrl(OPENTRIPMAP_ORIGIN, key, xid));
  if (!result) {
    return c.json({ error: "OpenTripMap request failed" }, 502);
  }
  if (result.status === 404) {
    return c.json({ error: "Place not found" }, 404);
  }

  const place = result.status === 200 ? placeDetail(result.body) : null;
  if (!place) {
    return c.json({ error: "OpenTripMap request failed" }, 502);
  }

  return c.json({ place });
});

function apiKey(): string | null {
  const key = process.env.OPENTRIPMAP_API_KEY?.trim();
  return key ? key : null;
}

async function fetchOpenTripMap(url: string): Promise<{ status: number; body: unknown } | null> {
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const body: unknown = await response.json().catch(() => null);
    return { status: response.status, body };
  } catch {
    return null;
  }
}

export default app;
