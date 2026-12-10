import type { PlaceDetail, PlaceSummary } from "@tourism/places";

export function placeSummariesFromBody(body: unknown): PlaceSummary[] | null {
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

export function placeDetailFromBody(body: unknown): PlaceDetail | null {
  const record = recordOf(body);
  if (!record) {
    return null;
  }

  const summary = summaryOf(record.place);
  const place = recordOf(record.place);
  if (!summary || !place) {
    return null;
  }

  return {
    ...summary,
    description: optionalText(place.description),
    imageUrl: optionalHttpUrl(place.imageUrl),
    wikipediaUrl: optionalHttpUrl(place.wikipediaUrl),
  };
}

export function errorMessage(body: unknown, fallback: string): string {
  const record = recordOf(body);
  if (!record || typeof record.error !== "string") {
    return fallback;
  }

  const message = record.error.trim();
  return message === "" ? fallback : message;
}

function summaryOf(item: unknown): PlaceSummary | null {
  const record = recordOf(item);
  if (!record) {
    return null;
  }

  const id = textOf(record.id);
  const name = textOf(record.name);
  const longitude = coordinate(record.longitude, -180, 180);
  const latitude = coordinate(record.latitude, -90, 90);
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

function optionalText(value: unknown): string | null {
  if (value == null) {
    return null;
  }

  return textOf(value);
}

function optionalHttpUrl(value: unknown): string | null {
  if (value == null) {
    return null;
  }

  const text = textOf(value);
  if (!text) {
    return null;
  }

  return httpUrl(text);
}

function httpUrl(text: string): string | null {
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function coordinate(value: unknown, min: number, max: number): number | null {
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
