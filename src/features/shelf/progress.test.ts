import { describe, expect, it } from "vitest";
import { progressPercent } from "./progress";

describe("progressPercent", () => {
  it("returns a rounded percentage for known totals", () => {
    expect(progressPercent(50, 100)).toBe(50);
    expect(progressPercent(1, 3)).toBe(33);
    expect(progressPercent(2, 3)).toBe(67);
  });

  it("clamps to 0-100", () => {
    expect(progressPercent(-5, 100)).toBe(0);
    expect(progressPercent(150, 100)).toBe(100);
  });

  it("returns null when the total is unknown", () => {
    expect(progressPercent(42, null)).toBeNull();
    expect(progressPercent(42, undefined)).toBeNull();
    expect(progressPercent(42, 0)).toBeNull();
  });

  it("uses a custom page count through the caller's effective total", () => {
    const customTotal = 200;
    expect(progressPercent(50, customTotal)).toBe(25);
  });
});
