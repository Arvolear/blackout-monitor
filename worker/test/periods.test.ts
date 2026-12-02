import { describe, expect, it } from "vitest";
import { forecast, GAP, status } from "../src/periods";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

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

describe("forecast", () => {
  const now = 10 * DAY + 12 * HOUR;
  const daily = Array.from({ length: 11 }, (_, day) => ({
    start: (day - 1) * DAY + 22 * HOUR,
    end: Math.min(day * DAY + 18 * HOUR, now),
  }));

  it("needs enough history", () => {
    expect(forecast([{ start: now - 2 * DAY, end: now }], now)).toBeNull();
  });

  it("predicts the daily outage", () => {
    expect(forecast(daily, now)).toEqual({ at: 10 * DAY + 18 * HOUR + 15 * 60_000, chance: 1 });
  });

  it("predicts the power coming back", () => {
    const off = daily.slice(0, -1);
    expect(forecast(off, 9 * DAY + 20 * HOUR)).toEqual({ at: 9 * DAY + 22 * HOUR, chance: 1 });
  });
});
