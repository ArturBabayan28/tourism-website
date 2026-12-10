import {
  errorMessage,
  placeDetailFromBody,
  placeSummariesFromBody,
} from "../../../../../apps/web/app/map/place-response";

describe("placeSummariesFromBody", () => {
  it("reads places and skips an item without a name", () => {
    const body = {
      places: [
        { id: "W1", name: "Geghard", kinds: ["religion"], longitude: 44.8, latitude: 40.1 },
        { id: "W2", name: "", kinds: [], longitude: 44.9, latitude: 40.2 },
      ],
    };

    const places = placeSummariesFromBody(body);

    expect(places).toEqual([
      { id: "W1", name: "Geghard", kinds: ["religion"], longitude: 44.8, latitude: 40.1 },
    ]);
  });

  it("returns null when places is missing", () => {
    const body = { ok: true };

    const places = placeSummariesFromBody(body);

    expect(places).toBeNull();
  });
});

describe("placeDetailFromBody", () => {
  it("reads the description, image, and wikipedia link", () => {
    const body = {
      place: {
        id: "W1",
        name: "Geghard",
        kinds: ["religion"],
        longitude: 44.8,
        latitude: 40.1,
        description: "A monastery.",
        imageUrl: "https://example.com/geghard.jpg",
        wikipediaUrl: "https://example.com/geghard",
      },
    };

    const place = placeDetailFromBody(body);

    expect(place).toEqual(body.place);
  });

  it("drops a wikipedia value that is not an http address", () => {
    const body = {
      place: {
        id: "W1",
        name: "Geghard",
        kinds: [],
        longitude: 44.8,
        latitude: 40.1,
        description: null,
        imageUrl: null,
        wikipediaUrl: "javascript:alert(1)",
      },
    };

    const place = placeDetailFromBody(body);

    expect(place?.wikipediaUrl).toBeNull();
  });
});

describe("errorMessage", () => {
  it("returns the error string from the body", () => {
    const body = { error: "OPENTRIPMAP_API_KEY is not set" };

    const message = errorMessage(body, "Places could not be loaded.");

    expect(message).toBe("OPENTRIPMAP_API_KEY is not set");
  });

  it("returns the fallback when the error is blank", () => {
    const body = { error: "  " };

    const message = errorMessage(body, "Places could not be loaded.");

    expect(message).toBe("Places could not be loaded.");
  });
});
