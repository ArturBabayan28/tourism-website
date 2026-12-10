import type { Geometry, Position } from "geojson";
import type { PlaceSummary } from "@tourism/places";

export type MapBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

export function overlapWithCountry(view: MapBounds, country: MapBounds): MapBounds | null {
  const west = Math.max(view.west, country.west);
  const east = Math.min(view.east, country.east);
  const south = Math.max(view.south, country.south);
  const north = Math.min(view.north, country.north);
  if (west >= east || south >= north) {
    return null;
  }

  return { west, south, east, north };
}

export function boundsOfGeometries(geometries: readonly Geometry[]): MapBounds | null {
  return boundsOfPositions(geometries.flatMap(positionsOf));
}

export function placesInside(
  places: readonly PlaceSummary[],
  geometries: readonly Geometry[],
): PlaceSummary[] {
  return places.filter((place) => insideAny(place.longitude, place.latitude, geometries));
}

function boundsOfPositions(positions: readonly Position[]): MapBounds | null {
  const first = positions[0];
  if (!first || first[0] === undefined || first[1] === undefined) {
    return null;
  }

  let west = first[0];
  let south = first[1];
  let east = first[0];
  let north = first[1];
  for (const [lng, lat] of positions) {
    if (lng === undefined || lat === undefined) {
      continue;
    }
    west = Math.min(west, lng);
    south = Math.min(south, lat);
    east = Math.max(east, lng);
    north = Math.max(north, lat);
  }

  return { west, south, east, north };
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

function insideAny(longitude: number, latitude: number, geometries: readonly Geometry[]): boolean {
  return geometries.some((geometry) => covers(longitude, latitude, geometry));
}

function covers(longitude: number, latitude: number, geometry: Geometry): boolean {
  if (geometry.type === "Polygon") {
    return coversPolygon(longitude, latitude, geometry.coordinates);
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.some((polygon) => coversPolygon(longitude, latitude, polygon));
  }

  return false;
}

function coversPolygon(
  longitude: number,
  latitude: number,
  rings: readonly Position[][],
): boolean {
  const outer = rings[0];
  if (!outer || !contains(longitude, latitude, outer)) {
    return false;
  }

  return rings.slice(1).every((hole) => !contains(longitude, latitude, hole));
}

function contains(longitude: number, latitude: number, ring: readonly Position[]): boolean {
  let inside = false;
  for (let index = 0; index < ring.length; index += 1) {
    const current = ring[index];
    const previous = ring[atPrevious(index, ring.length)];
    if (current && previous && rayCrosses(longitude, latitude, previous, current)) {
      inside = !inside;
    }
  }

  return inside;
}

function atPrevious(index: number, length: number): number {
  return index === 0 ? length - 1 : index - 1;
}

function rayCrosses(
  longitude: number,
  latitude: number,
  start: Position,
  end: Position,
): boolean {
  const [x1, y1] = start;
  const [x2, y2] = end;
  if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) {
    return false;
  }
  if ((y1 > latitude) === (y2 > latitude)) {
    return false;
  }

  const xAtLatitude = ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1;
  return longitude < xAtLatitude;
}
