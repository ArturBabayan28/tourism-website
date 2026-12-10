import { envAssignment } from "../../../../apps/integration-api/src/env-assignment";

describe("envAssignment", () => {
  it("returns null for a comment", () => {
    const line = "# OPENTRIPMAP_API_KEY=secret";

    const assignment = envAssignment(line);

    expect(assignment).toBeNull();
  });

  it("reads a key and a value", () => {
    const line = "OPENTRIPMAP_API_KEY=abc123";

    const assignment = envAssignment(line);

    expect(assignment).toEqual({ key: "OPENTRIPMAP_API_KEY", value: "abc123" });
  });

  it("strips quotes around the value", () => {
    const line = 'PORT="3002"';

    const assignment = envAssignment(line);

    expect(assignment).toEqual({ key: "PORT", value: "3002" });
  });
});
