import { isPlaceId } from "../../../../apps/integration-api/src/place-id";

describe("isPlaceId", () => {
  it("accepts an OpenTripMap id of letters and digits", () => {
    const xid = "W286786280";

    const accepted = isPlaceId(xid);

    expect(accepted).toBe(true);
  });

  it("rejects an id that contains a slash", () => {
    const xid = "W286/786";

    const accepted = isPlaceId(xid);

    expect(accepted).toBe(false);
  });
});
