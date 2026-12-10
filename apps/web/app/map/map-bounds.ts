export type MapBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

export function boundsQuery(bounds: MapBounds): string {
  const params = new URLSearchParams({
    lon_min: String(bounds.west),
    lat_min: String(bounds.south),
    lon_max: String(bounds.east),
    lat_max: String(bounds.north),
  });

  return params.toString();
}

export function boundsKey(bounds: MapBounds): string {
  return [bounds.west, bounds.south, bounds.east, bounds.north]
    .map((value) => value.toFixed(4))
    .join(",");
}
