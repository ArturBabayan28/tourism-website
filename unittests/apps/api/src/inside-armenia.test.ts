import type { Polygon } from "geojson";
import {
  boundsOfGeometries,
  overlapWithCountry,
  placesInside,
} from "../../../../apps/api/src/inside-armenia";

const square: Polygon = {
  type: "Polygon",
  coordinates: [
    [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
      [0, 0],
    ],
  ],
};

const squareWithHole: Polygon = {
  type: "Polygon",
  coordinates: [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
    [
      [4, 4],
      [6, 4],
      [6, 6],
      [4, 6],
      [4, 4],
    ],
  ],
};

const cover: Polygon = {
  type: "Polygon",
  coordinates: [
    [
      [4, 4],
      [6, 4],
      [6, 6],
      [4, 6],
      [4, 4],
    ],
  ],
};

describe("overlapWithCountry", () => {
  it("keeps only the part of the view that overlaps the country", () => {
    const view = { west: 43, south: 38, east: 47, north: 42 };
    const country = { west: 43.5, south: 38.8, east: 46.6, north: 41.3 };

    const overlap = overlapWithCountry(view, country);

    expect(overlap).toEqual(country);
  });

  it("returns null when the view misses the country", () => {
    const view = { west: 10, south: 10, east: 11, north: 11 };
    const country = { west: 43.5, south: 38.8, east: 46.6, north: 41.3 };

    const overlap = overlapWithCountry(view, country);

    expect(overlap).toBeNull();
  });
});

describe("boundsOfGeometries", () => {
  it("returns the box around the geometries", () => {
    const bounds = boundsOfGeometries([square]);

    expect(bounds).toEqual({ west: 0, south: 0, east: 2, north: 2 });
  });

  it("returns null when there is no position", () => {
    const bounds = boundsOfGeometries([]);

    expect(bounds).toBeNull();
  });
});

describe("placesInside", () => {
  it("keeps a place inside the outline and drops one outside it", () => {
    const places = [
      { id: "in", name: "Inside", kinds: [], longitude: 1, latitude: 1 },
      { id: "out", name: "Outside", kinds: [], longitude: 3, latitude: 3 },
    ];

    const kept = placesInside(places, [square]);

    expect(kept).toEqual([places[0]]);
  });

  it("drops a place that sits in a hole", () => {
    const places = [{ id: "hole", name: "Hole", kinds: [], longitude: 5, latitude: 5 }];

    const kept = placesInside(places, [squareWithHole]);

    expect(kept).toEqual([]);
  });

  it("keeps a place in a hole when another outline covers it", () => {
    const places = [{ id: "hole", name: "Hole", kinds: [], longitude: 5, latitude: 5 }];

    const kept = placesInside(places, [squareWithHole, cover]);

    expect(kept).toEqual(places);
  });
});
