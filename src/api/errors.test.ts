import { describe, expect, it } from "vitest";
import { mapApiError } from "./errors";

describe("mapApiError", () => {
  it("maps a 403 with a feature to the premium upgrade state", () => {
    const mapped = mapApiError(403, {
      detail: "Premium required",
      feature: "stats",
    });

    expect(mapped.kind).toBe("premium");
    expect(mapped.feature).toBe("stats");
    expect(mapped.message).toContain("stats");
  });

  it("maps 429 to a slow-down message", () => {
    const mapped = mapApiError(429, { detail: "Rate limit exceeded" });

    expect(mapped.kind).toBe("rate-limited");
    expect(mapped.status).toBe(429);
    expect(mapped.message).toMatch(/slow down/i);
  });

  it("maps 404 to not available", () => {
    const mapped = mapApiError(404, { detail: "Profile not found" });

    expect(mapped.kind).toBe("not-found");
    expect(mapped.message).toBe("Profile not found");
  });

  it("maps 422 validation details to per-field messages", () => {
    const mapped = mapApiError(422, {
      detail: [
        {
          loc: ["body", "timezone"],
          msg: "timezone must be a valid IANA timezone name",
          type: "value_error",
        },
      ],
    });

    expect(mapped.kind).toBe("validation");
    expect(mapped.fields).toEqual([
      {
        field: "timezone",
        message: "timezone must be a valid IANA timezone name",
      },
    ]);
  });

  it("treats a missing status as a network problem and 503 as unavailable", () => {
    expect(mapApiError(undefined).kind).toBe("network");
    expect(mapApiError(503, { detail: "down" }).kind).toBe("unavailable");
  });
});
