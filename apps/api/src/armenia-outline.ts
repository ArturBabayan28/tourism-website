import type { FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import regions from "./armenia-regions.cjs";
import { boundsOfGeometries } from "./inside-armenia";

const collection = regions as FeatureCollection<Geometry, GeoJsonProperties>;

export const armeniaShapes: readonly Geometry[] = collection.features.map(
  (feature) => feature.geometry,
);

export const armeniaBounds = boundsOfGeometries(armeniaShapes);
