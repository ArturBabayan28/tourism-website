import type { Polygon } from "geojson";
import {
  boundsOfGeometry,
  framePadding,
  viewPitch,
  median,
  padBounds,
  zoomLimits,
} from "../../../../../apps/web/app/map/view-limits";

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
  it("stops zoom-out at the country and zoom-in at the median region", () => {
    const regionZooms = [6, 7, 8];

    const limits = zoomLimits(5, regionZooms);

    expect(limits).toEqual({ minZoom: 5, maxZoom: 7 });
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
