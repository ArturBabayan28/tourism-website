import { placesFeatureCollection } from "../../../../../apps/web/app/map/place-points";

describe("placesFeatureCollection", () => {
  it("draws each place as a point at its longitude and latitude", () => {
    const places = [
      {
        id: "W1",
        name: "Geghard",
        kinds: ["religion"],
        longitude: 44.8,
        latitude: 40.1,
      },
    ];

    const collection = placesFeatureCollection(places);

    expect(collection).toEqual({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          id: "W1",
          geometry: { type: "Point", coordinates: [44.8, 40.1] },
          properties: { id: "W1", name: "Geghard" },
        },
      ],
    });
  });
});
