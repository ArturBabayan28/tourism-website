import { kindLabel } from "../../../../../apps/web/app/map/kind-label";

describe("kindLabel", () => {
  it("uses the first kind other than interesting_places, with spaces", () => {
    const kinds = ["interesting_places", "other_museums"];

    const label = kindLabel(kinds);

    expect(label).toBe("other museums");
  });

  it("returns an empty string when every kind is interesting_places", () => {
    const kinds = ["interesting_places"];

    const label = kindLabel(kinds);

    expect(label).toBe("");
  });
});
