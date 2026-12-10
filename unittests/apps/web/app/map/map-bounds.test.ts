import { boundsKey, boundsQuery } from "../../../../../apps/web/app/map/map-bounds";

describe("boundsQuery", () => {
  it("names the west, south, east, and north edges for the places request", () => {
    const bounds = { west: 44.1, south: 40.2, east: 45.3, north: 41.4 };

    const query = new URLSearchParams(boundsQuery(bounds));

    expect(query.get("lon_min")).toBe("44.1");
    expect(query.get("lat_min")).toBe("40.2");
    expect(query.get("lon_max")).toBe("45.3");
    expect(query.get("lat_max")).toBe("41.4");
  });
});

describe("boundsKey", () => {
  it("rounds each edge to four decimal degrees", () => {
    const bounds = { west: 44.12344, south: 40, east: 45.5, north: 41 };

    const key = boundsKey(bounds);

    expect(key).toBe("44.1234,40.0000,45.5000,41.0000");
  });
});
