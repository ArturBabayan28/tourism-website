import { parseBbox } from "../../../../apps/integration-api/src/bbox";

describe("parseBbox", () => {
  it("returns the four edges of a west-to-east, south-to-north box", () => {
    const query = { lon_min: "43.4", lat_min: "38.8", lon_max: "46.6", lat_max: "41.3" };

    const bbox = parseBbox(query);

    expect(bbox).toEqual({ lonMin: 43.4, latMin: 38.8, lonMax: 46.6, latMax: 41.3 });
  });

  it("returns null when the west edge is east of the east edge", () => {
    const query = { lon_min: "46", lat_min: "38", lon_max: "44", lat_max: "41" };

    const bbox = parseBbox(query);

    expect(bbox).toBeNull();
  });

  it("returns null when a latitude is outside the world", () => {
    const query = { lon_min: "44", lat_min: "38", lon_max: "45", lat_max: "95" };

    const bbox = parseBbox(query);

    expect(bbox).toBeNull();
  });
});
