import type { PlaceSummary } from "@tourism/places";
import { armeniaBounds, armeniaShapes } from "./armenia-outline";
import {
  overlapWithCountry,
  placesInside,
  type MapBounds,
} from "./inside-armenia";

export type ViewQuery = {
  lon_min?: string;
  lon_max?: string;
  lat_min?: string;
  lat_max?: string;
};

export type Upstream = {
  status: number;
  body: string;
};

const COORDINATE = /^[+-]?(?:\d+\.?\d*|\d*\.\d+)$/;

export function boundsFromQuery(query: ViewQuery): MapBounds | null {
  const west = coordinate(query.lon_min, -180, 180);
  const east = coordinate(query.lon_max, -180, 180);
  const south = coordinate(query.lat_min, -90, 90);
  const north = coordinate(query.lat_max, -90, 90);
  if (west == null || east == null || south == null || north == null) {
    return null;
  }
  if (west >= east || south >= north) {
    return null;
  }

  return { west, south, east, north };
}

export async function listPlacesInArmenia(
  query: ViewQuery,
  forward: (pathAndQuery: string) => Promise<Upstream>,
): Promise<Upstream> {
  const view = boundsFromQuery(query);
  if (!view) {
    return jsonBody(400, { error: "Invalid bounding box" });
  }

  const area = clipToArmenia(view);
  if (!area) {
    return jsonBody(200, { places: [] });
  }

  const result = await forward(`/places?${boundsSearch(area)}`);
  return filteredList(result);
}

function clipToArmenia(view: MapBounds): MapBounds | null {
  if (!armeniaBounds) {
    return null;
  }

  return overlapWithCountry(view, armeniaBounds);
}

function filteredList(result: Upstream): Upstream {
  if (result.status !== 200) {
    return result;
  }

  const places = summariesFromBody(parsedJson(result.body));
  if (!places) {
    return jsonBody(502, { error: "OpenTripMap request failed" });
  }

  return jsonBody(200, { places: placesInside(places, armeniaShapes) });
}

function boundsSearch(bounds: MapBounds): string {
  return new URLSearchParams({
    lon_min: String(bounds.west),
    lat_min: String(bounds.south),
    lon_max: String(bounds.east),
    lat_max: String(bounds.north),
  }).toString();
}

function summariesFromBody(body: unknown): PlaceSummary[] | null {
  const record = recordOf(body);
  if (!record || !Array.isArray(record.places)) {
    return null;
  }

  const places: PlaceSummary[] = [];
  for (const item of record.places) {
    const place = summaryOf(item);
    if (place) {
      places.push(place);
    }
  }

  return places;
}

function summaryOf(item: unknown): PlaceSummary | null {
  const record = recordOf(item);
  if (!record) {
    return null;
  }

  const id = textOf(record.id);
  const name = textOf(record.name);
  const longitude = finiteCoordinate(record.longitude, -180, 180);
  const latitude = finiteCoordinate(record.latitude, -90, 90);
  if (!id || !name || longitude == null || latitude == null) {
    return null;
  }

  return { id, name, kinds: kindsOf(record.kinds), longitude, latitude };
}

function kindsOf(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((kind) => {
    const text = textOf(kind);
    return text ? [text] : [];
  });
}

function finiteCoordinate(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }
  if (value < min || value > max) {
    return null;
  }

  return value;
}

function textOf(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function recordOf(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function coordinate(value: string | undefined, min: number, max: number): number | null {
  if (value == null || !COORDINATE.test(value.trim())) {
    return null;
  }

  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    return null;
  }

  return number;
}

function parsedJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

function jsonBody(status: number, body: unknown): Upstream {
  return { status, body: JSON.stringify(body) };
}
