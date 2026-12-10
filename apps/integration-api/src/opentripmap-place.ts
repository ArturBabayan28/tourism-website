import type { PlaceDetail, PlaceSummary } from "@tourism/places";

export function placeSummaries(body: unknown): PlaceSummary[] | null {
  if (!Array.isArray(body)) {
    return null;
  }

  return body.flatMap((item) => {
    const place = placeSummary(item);
    return place ? [place] : [];
  });
}

export function placeDetail(body: unknown): PlaceDetail | null {
  const summary = placeSummary(body);
  const record = recordOf(body);
  if (!summary || !record) {
    return null;
  }

  return {
    ...summary,
    description: descriptionOf(record),
    imageUrl: imageOf(record),
    wikipediaUrl: httpUrlOf(record.wikipedia),
  };
}

function placeSummary(item: unknown): PlaceSummary | null {
  const record = recordOf(item);
  if (!record) {
    return null;
  }

  const id = textOf(record.xid);
  const name = textOf(record.name);
  const point = pointOf(record.point);
  if (!id || !name || !point) {
    return null;
  }

  return {
    id,
    name,
    kinds: kindsOf(record.kinds),
    longitude: point.longitude,
    latitude: point.latitude,
  };
}

function descriptionOf(record: Record<string, unknown>): string | null {
  const fromWikipedia = nestedText(record.wikipedia_extracts, "text");
  if (fromWikipedia) {
    return fromWikipedia;
  }

  return nestedText(record.info, "descr");
}

function imageOf(record: Record<string, unknown>): string | null {
  const preview = recordOf(record.preview);
  const fromPreview = preview ? httpUrlOf(preview.source) : null;
  if (fromPreview) {
    return fromPreview;
  }

  return httpUrlOf(record.image);
}

function nestedText(value: unknown, key: string): string | null {
  const record = recordOf(value);
  if (!record) {
    return null;
  }

  return textOf(record[key]);
}

function kindsOf(value: unknown): string[] {
  const text = textOf(value);
  if (!text) {
    return [];
  }

  return text.split(",").flatMap((kind) => {
    const trimmed = kind.trim();
    return trimmed ? [trimmed] : [];
  });
}

function pointOf(value: unknown): { longitude: number; latitude: number } | null {
  const record = recordOf(value);
  if (!record) {
    return null;
  }

  const longitude = coordinate(record.lon, -180, 180);
  const latitude = coordinate(record.lat, -90, 90);
  if (longitude == null || latitude == null) {
    return null;
  }

  return { longitude, latitude };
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

function httpUrlOf(value: unknown): string | null {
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

function recordOf(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}
