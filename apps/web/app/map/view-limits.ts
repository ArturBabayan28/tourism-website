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
  const originLng = first?.[0];
  const originLat = first?.[1];
  if (originLng == null || originLat == null) {
    return null;
  }

  let west = originLng;
  let south = originLat;
  let east = originLng;
  let north = originLat;

  for (const position of positions) {
    const lng = position[0];
    const lat = position[1];
    if (lng == null || lat == null) {
      continue;
    }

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

const CLOSEST_ZOOM_SHARE = 0.3;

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

  const minZoom = Math.min(countryZoom, regionZoom);
  const fullZoom = Math.max(countryZoom, regionZoom);

  return {
    minZoom,
    maxZoom: minZoom + (fullZoom - minZoom) * CLOSEST_ZOOM_SHARE,
  };
}

export function framePadding(viewportWidth: number): FramePadding {
  if (viewportWidth < 640) {
    return { top: 36, right: 16, bottom: 36, left: 16 };
  }

  return { top: 40, right: 40, bottom: 56, left: 40 };
}

const PAN_ZOOM_GAP = 0.01;

export function viewPitch(viewportWidth: number): number {
  return viewportWidth < 640 ? 42 : 50;
}

export function canPan(zoom: number, minZoom: number): boolean {
  if (!Number.isFinite(zoom) || !Number.isFinite(minZoom)) {
    return false;
  }

  return zoom > minZoom + PAN_ZOOM_GAP;
}

export type LngLatBox = {
  west: number;
  south: number;
  east: number;
  north: number;
};

const EDGE = 1e-7;

export function offsetToStayInside(view: LngLatBox, limit: LngLatBox): { lng: number; lat: number } {
  return {
    lng: axisOffset(view.west, view.east, limit.west, limit.east),
    lat: axisOffset(view.south, view.north, limit.south, limit.north),
  };
}

function axisOffset(viewMin: number, viewMax: number, limitMin: number, limitMax: number): number {
  const pastStart = limitMin - viewMin;
  const pastEnd = viewMax - limitMax;
  if (viewMax - viewMin >= limitMax - limitMin) {
    return (limitMin + limitMax) / 2 - (viewMin + viewMax) / 2;
  }
  if (pastStart > EDGE) {
    return pastStart;
  }
  if (pastEnd > EDGE) {
    return -pastEnd;
  }

  return 0;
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
