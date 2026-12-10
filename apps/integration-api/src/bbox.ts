const COORDINATE = /^[+-]?(?:\d+\.?\d*|\d*\.\d+)$/;

export type Bbox = {
  lonMin: number;
  lonMax: number;
  latMin: number;
  latMax: number;
};

export function parseBbox(query: {
  lon_min?: string;
  lon_max?: string;
  lat_min?: string;
  lat_max?: string;
}): Bbox | null {
  const lonMin = parseCoord(query.lon_min);
  const lonMax = parseCoord(query.lon_max);
  const latMin = parseCoord(query.lat_min);
  const latMax = parseCoord(query.lat_max);
  if (lonMin == null || lonMax == null || latMin == null || latMax == null) {
    return null;
  }
  if (!inWorldRange(lonMin, lonMax, latMin, latMax) || !runsSouthWestToNorthEast(lonMin, lonMax, latMin, latMax)) {
    return null;
  }

  return { lonMin, lonMax, latMin, latMax };
}

function parseCoord(value: string | undefined): number | null {
  if (value == null || !COORDINATE.test(value.trim())) {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function inWorldRange(lonMin: number, lonMax: number, latMin: number, latMax: number): boolean {
  return lonMin >= -180 && lonMax <= 180 && latMin >= -90 && latMax <= 90;
}

function runsSouthWestToNorthEast(
  lonMin: number,
  lonMax: number,
  latMin: number,
  latMax: number,
): boolean {
  return lonMin < lonMax && latMin < latMax;
}
