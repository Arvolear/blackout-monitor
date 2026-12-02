export interface Period {
  start: number;
  end: number;
}

export const GAP = 90_000;

export function status(periods: Period[], now: number) {
  const last = periods.at(-1);
  if (!last) return { on: false, since: null };
  return now - last.end <= GAP ? { on: true, since: last.start } : { on: false, since: last.end };
}
