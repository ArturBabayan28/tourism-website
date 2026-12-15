import type { Polygon } from "geojson";
import {
  boundsOfGeometry,
  boundsOfPositions,
  framePadding,
  viewPitch,
  canPan,
  median,
  offsetToStayInside,
  padBounds,
  zoomLimits,
} from "../../../../../apps/web/app/map/view-limits";

describe("boundsOfPositions", () => {
  it("returns null when the first position has no latitude", () => {
    const positions = [[44]];

    const bounds = boundsOfPositions(positions);

    expect(bounds).toBeNull();
  });
});

describe("boundsOfGeometry", () => {
  it("returns the west, south, east, and north of a polygon", () => {
    const geometry: Polygon = {
      type: "Polygon",
      coordinates: [
        [
          [44, 40],
          [45, 40],
          [45, 41],
          [44, 41],
          [44, 40],
        ],
      ],
    };

    const bounds = boundsOfGeometry(geometry);

    expect(bounds).toEqual([
      [44, 40],
      [45, 41],
    ]);
  });
});

describe("zoomLimits", () => {
  it("stops zoom-in at 0.3 of the way from the country toward the median region", () => {
    const regionZooms = [6, 7, 8];

    const limits = zoomLimits(5, regionZooms);

    expect(limits).toEqual({ minZoom: 5, maxZoom: 5.6 });
  });
});

describe("framePadding", () => {
  it("uses a smaller inset on a phone width", () => {
    const phone = framePadding(390);
    const desktop = framePadding(1280);

    expect(phone.left).toBe(16);
    expect(desktop.left).toBe(40);
    expect(phone.bottom).toBe(36);
    expect(desktop.bottom).toBe(56);
    expect(viewPitch(390)).toBe(42);
    expect(viewPitch(1280)).toBe(50);
  });
});

describe("canPan", () => {
  it("stays still when the zoom is the full country view", () => {
    const zoom = 5;
    const minZoom = 5;

    const allowed = canPan(zoom, minZoom);

    expect(allowed).toBe(false);
  });

  it("allows a move once the view is zoomed in past the country", () => {
    const zoom = 5.2;
    const minZoom = 5;

    const allowed = canPan(zoom, minZoom);

    expect(allowed).toBe(true);
  });
});

describe("offsetToStayInside", () => {
  const limit = { west: 43, south: 39, east: 47, north: 41 };

  it("returns no move when the view is inside the limit", () => {
    const view = { west: 44, south: 39.5, east: 46, north: 40.5 };

    const offset = offsetToStayInside(view, limit);

    expect(offset).toEqual({ lng: 0, lat: 0 });
  });

  it("shifts west when the view crosses the eastern edge", () => {
    const view = { west: 45, south: 39.5, east: 47.4, north: 40.5 };

    const offset = offsetToStayInside(view, limit);

    expect(offset.lng).toBeCloseTo(-0.4);
    expect(offset.lat).toBe(0);
  });

  it("centers a view that is wider than the limit", () => {
    const view = { west: 40, south: 39.2, east: 46, north: 40.8 };

    const offset = offsetToStayInside(view, limit);

    expect(offset).toEqual({ lng: 2, lat: 0 });
  });
});

describe("median", () => {
  it("returns the middle value of an odd count", () => {
    const values = [8, 6, 7];

    const middle = median(values);

    expect(middle).toBe(7);
  });
});

describe("padBounds", () => {
  it("grows the box by the given fraction on every side", () => {
    const padded = padBounds(
      [
        [0, 0],
        [10, 10],
      ],
      0.1,
    );

    expect(padded).toEqual([
      [-1, -1],
      [11, 11],
    ]);
  });
});
