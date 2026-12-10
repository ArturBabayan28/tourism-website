import { placeDetailUrl, placeListUrl } from "../../../../apps/integration-api/src/opentripmap-url";

describe("placeListUrl", () => {
  it("asks for interesting places as json, capped at 500, inside the box", () => {
    const bbox = { lonMin: 44, lonMax: 45, latMin: 40, latMax: 41 };

    const url = new URL(placeListUrl("https://api.opentripmap.com", "test-key", bbox));

    expect(url.pathname).toBe("/0.1/en/places/bbox");
    expect(url.searchParams.get("lon_min")).toBe("44");
    expect(url.searchParams.get("lon_max")).toBe("45");
    expect(url.searchParams.get("lat_min")).toBe("40");
    expect(url.searchParams.get("lat_max")).toBe("41");
    expect(url.searchParams.get("kinds")).toBe("interesting_places");
    expect(url.searchParams.get("format")).toBe("json");
    expect(url.searchParams.get("limit")).toBe("500");
    expect(url.searchParams.get("apikey")).toBe("test-key");
  });
});

describe("placeDetailUrl", () => {
  it("requests one place by id in English", () => {
    const url = new URL(placeDetailUrl("https://api.opentripmap.com", "test-key", "W286786280"));

    expect(url.pathname).toBe("/0.1/en/places/xid/W286786280");
    expect(url.searchParams.get("apikey")).toBe("test-key");
  });
});
