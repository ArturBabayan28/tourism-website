import type { FeatureCollection, Point } from "geojson";
import type { PlaceSummary } from "@tourism/places";

export function placesFeatureCollection(places: readonly PlaceSummary[]): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: places.map((place) => ({
      type: "Feature",
      id: place.id,
      geometry: {
        type: "Point",
        coordinates: [place.longitude, place.latitude],
      },
      properties: {
        id: place.id,
        name: place.name,
      },
    })),
  };
}
