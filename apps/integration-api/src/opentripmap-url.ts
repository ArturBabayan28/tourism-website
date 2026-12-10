import type { Bbox } from "./bbox";

export const OPENTRIPMAP_ORIGIN = "https://api.opentripmap.com";

const LIST_LIMIT = "500";

export function placeListUrl(origin: string, apiKey: string, bbox: Bbox): string {
  const url = new URL("/0.1/en/places/bbox", origin);
  url.searchParams.set("lon_min", String(bbox.lonMin));
  url.searchParams.set("lon_max", String(bbox.lonMax));
  url.searchParams.set("lat_min", String(bbox.latMin));
  url.searchParams.set("lat_max", String(bbox.latMax));
  url.searchParams.set("kinds", "interesting_places");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", LIST_LIMIT);
  url.searchParams.set("apikey", apiKey);
  return url.toString();
}

export function placeDetailUrl(origin: string, apiKey: string, xid: string): string {
  const url = new URL(`/0.1/en/places/xid/${encodeURIComponent(xid)}`, origin);
  url.searchParams.set("apikey", apiKey);
  return url.toString();
}
