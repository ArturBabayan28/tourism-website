import type { Geometry, Position } from "geojson";

export type LngLatBounds = [[number, number], [number, number]];

export type FramePadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export function boundsOfPositions(positions: readonly Position[]): LngLatBounds | null {
  const first = positions[0];
  if (!first) {
    return null;
  }

  let west = first[0];
  let south = first[1];
  let east = first[0];
  let north = first[1];

  for (const [lng, lat] of positions) {
    west = Math.min(west, lng);
    south = Math.min(south, lat);
    east = Math.max(east, lng);
    north = Math.max(north, lat);
  }

  return [
    [west, south],
    [east, north],
  ];
}

export function boundsOfGeometry(geometry: Geometry): LngLatBounds | null {
  return boundsOfPositions(positionsOf(geometry));
}

export function unionBounds(bounds: readonly LngLatBounds[]): LngLatBounds | null {
  return boundsOfPositions(bounds.flatMap((box) => [box[0], box[1]]));
}

export function padBounds(bounds: LngLatBounds, fraction: number): LngLatBounds {
  const [[west, south], [east, north]] = bounds;
  const lngPad = (east - west) * fraction;
  const latPad = (north - south) * fraction;

  return [
    [west - lngPad, south - latPad],
    [east + lngPad, north + latPad],
  ];
}

export function median(values: readonly number[]): number | null {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const lower = sorted[mid - 1];
  const upper = sorted[mid];

  if (upper == null) {
    return null;
  }
  if (sorted.length % 2 === 1 || lower == null) {
    return upper;
  }

  return (lower + upper) / 2;
}

export function zoomLimits(
  countryZoom: number,
  regionZooms: readonly number[],
): { minZoom: number; maxZoom: number } | null {
  if (!Number.isFinite(countryZoom)) {
    return null;
  }

  const regionZoom = median(regionZooms);
  if (regionZoom == null) {
    return { minZoom: countryZoom, maxZoom: countryZoom };
  }

  return {
    minZoom: Math.min(countryZoom, regionZoom),
    maxZoom: Math.max(countryZoom, regionZoom),
  };
}

export function framePadding(viewportWidth: number): FramePadding {
  if (viewportWidth < 640) {
    return { top: 36, right: 16, bottom: 36, left: 16 };
  }

  return { top: 40, right: 40, bottom: 56, left: 40 };
}

export function viewPitch(viewportWidth: number): number {
  return viewportWidth < 640 ? 42 : 50;
}

function positionsOf(geometry: Geometry): Position[] {
  if (geometry.type === "GeometryCollection") {
    return geometry.geometries.flatMap(positionsOf);
  }

  return flattenPositions(geometry.coordinates);
}

function flattenPositions(value: unknown): Position[] {
  if (!Array.isArray(value)) {
    return [];
  }
  if (typeof value[0] === "number") {
    return [value as Position];
  }

  return value.flatMap(flattenPositions);
}
