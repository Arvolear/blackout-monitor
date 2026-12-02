import { describe, expect, it } from "vitest";
import { GAP, status } from "../src/periods";

describe("status", () => {
  it("has no data without periods", () => {
    expect(status([], 1000)).toEqual({ on: false, since: null });
  });

  it("is on within the gap", () => {
    expect(status([{ start: 0, end: 1000 }], 1000 + GAP)).toEqual({ on: true, since: 0 });
  });

  it("is off after the gap", () => {
    expect(status([{ start: 0, end: 1000 }], 1001 + GAP)).toEqual({ on: false, since: 1000 });
  });
});
