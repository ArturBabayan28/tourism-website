import { placeDetail, placeSummaries } from "../../../../apps/integration-api/src/opentripmap-place";

describe("placeSummaries", () => {
  it("keeps places that have a name and a point", () => {
    const body = [
      {
        xid: "W1",
        name: "Geghard",
        kinds: "religion, interesting_places",
        point: { lon: 44.8, lat: 40.1 },
      },
      { xid: "W2", name: "  ", point: { lon: 44.9, lat: 40.2 } },
    ];

    const places = placeSummaries(body);

    expect(places).toEqual([
      {
        id: "W1",
        name: "Geghard",
        kinds: ["religion", "interesting_places"],
        longitude: 44.8,
        latitude: 40.1,
      },
    ]);
  });

  it("returns null when the body is not a list", () => {
    const body = { error: "no" };

    const places = placeSummaries(body);

    expect(places).toBeNull();
  });
});

describe("placeDetail", () => {
  it("prefers the Wikipedia text and the preview image", () => {
    const body = {
      xid: "W286786280",
      name: "Bellfry",
      kinds: "architecture,towers",
      point: { lon: 38.36, lat: 59.85 },
      wikipedia: "https://example.com/bellfry",
      wikipedia_extracts: { text: "From Wikipedia" },
      info: { descr: "From the source" },
      preview: { source: "https://example.com/preview.jpg" },
      image: "https://example.com/full.jpg",
    };

    const place = placeDetail(body);

    expect(place).toEqual({
      id: "W286786280",
      name: "Bellfry",
      kinds: ["architecture", "towers"],
      longitude: 38.36,
      latitude: 59.85,
      description: "From Wikipedia",
      imageUrl: "https://example.com/preview.jpg",
      wikipediaUrl: "https://example.com/bellfry",
    });
  });

  it("drops a wikipedia value that is not an http address", () => {
    const body = {
      xid: "W286786280",
      name: "Bellfry",
      kinds: "architecture",
      point: { lon: 38.36, lat: 59.85 },
      wikipedia: "javascript:alert(1)",
    };

    const place = placeDetail(body);

    expect(place?.wikipediaUrl).toBeNull();
  });
});
