import { describe, expect, it } from "vitest";
import { forecast, GAP, status } from "../src/periods";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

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

  it("ignores blips", () => {
    const periods = [
      { start: 0, end: 5 * HOUR },
      { start: 5 * HOUR + 2 * MINUTE, end: 8 * HOUR },
    ];
    expect(status(periods, 8 * HOUR)).toEqual({ on: true, since: 0 });
  });
});

describe("forecast", () => {
  const periods = [
    { start: 0, end: 10 * HOUR },
    { start: 16 * HOUR, end: 28 * HOUR },
    { start: 28 * HOUR + 2 * MINUTE, end: 30 * HOUR },
    { start: 35 * HOUR, end: 43 * HOUR },
  ];

  it("predicts the outage after a typical stretch with light", () => {
    expect(forecast(periods, 43 * HOUR)).toEqual({ at: 49 * HOUR });
  });

  it("predicts the light after a typical outage", () => {
    expect(forecast(periods, 44 * HOUR)).toEqual({ at: 49 * HOUR });
  });

  it("needs a past outage", () => {
    expect(forecast(periods.slice(0, 1), 11 * HOUR)).toBeNull();
  });

  it("waits out blips", () => {
    expect(forecast(periods, 43 * HOUR + 3 * MINUTE)).toBeNull();
  });

  it("needs a longer past stretch", () => {
    expect(forecast(periods.slice(0, 2), 27 * HOUR)).toBeNull();
  });
});
