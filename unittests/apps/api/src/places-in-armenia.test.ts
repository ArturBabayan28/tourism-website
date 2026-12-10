import { boundsFromQuery, listPlacesInArmenia } from "../../../../apps/api/src/places-in-armenia";

const wideView = {
  lon_min: "40",
  lat_min: "38",
  lon_max: "50",
  lat_max: "43",
};

describe("boundsFromQuery", () => {
  it("reads a rectangle from the query", () => {
    const query = { lon_min: "43", lat_min: "39", lon_max: "46", lat_max: "41" };

    const bounds = boundsFromQuery(query);

    expect(bounds).toEqual({ west: 43, south: 39, east: 46, north: 41 });
  });

  it("returns null when a side is missing", () => {
    const query = { lon_min: "43", lat_min: "39", lon_max: "46" };

    const bounds = boundsFromQuery(query);

    expect(bounds).toBeNull();
  });
});

describe("listPlacesInArmenia", () => {
  it("returns an empty list and does not call upstream when the view misses Armenia", async () => {
    const query = { lon_min: "10", lat_min: "10", lon_max: "11", lat_max: "11" };
    const forward = jest.fn();

    const result = await listPlacesInArmenia(query, forward);

    expect(result).toEqual({ status: 200, body: JSON.stringify({ places: [] }) });
    expect(forward).not.toHaveBeenCalled();
  });

  it("drops a place outside the outline", async () => {
    const forward = async () => ({
      status: 200,
      body: JSON.stringify({
        places: [
          { id: "in", name: "Yerevan", kinds: ["interesting_places"], longitude: 44.5, latitude: 40.2 },
          { id: "out", name: "Outside", kinds: [], longitude: 46, latitude: 42.5 },
        ],
      }),
    });

    const result = await listPlacesInArmenia(wideView, forward);

    expect(JSON.parse(result.body)).toEqual({
      places: [
        { id: "in", name: "Yerevan", kinds: ["interesting_places"], longitude: 44.5, latitude: 40.2 },
      ],
    });
  });

  it("asks upstream for the part of the view that overlaps Armenia", async () => {
    let path = "";
    const forward = async (pathAndQuery: string) => {
      path = pathAndQuery;
      return { status: 200, body: JSON.stringify({ places: [] }) };
    };

    await listPlacesInArmenia(wideView, forward);

    const params = new URLSearchParams(path.slice(path.indexOf("?") + 1));
    expect(Number(params.get("lon_min"))).toBeGreaterThan(40);
  });
});
