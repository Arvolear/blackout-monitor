export interface Period {
  start: number;
  end: number;
}

export const GAP = 60_000;
export const BLIP = 2 * 60_000;
export const DAY = 86_400_000;
export const HISTORY = 14 * DAY;

export function merge<T extends Period>(periods: T[]) {
  const merged: T[] = [];
  for (const period of periods) {
    const last = merged.at(-1);
    if (last && period.start - last.end <= BLIP) last.end = period.end;
    else merged.push({ ...period });
  }
  return merged;
}

export function status(periods: Period[], now: number) {
  const last = periods.at(-1);
  if (!last) return { on: false, since: null };
  if (now - last.end > GAP) return { on: false, since: last.end };
  return { on: true, since: merge(periods).at(-1)!.start };
}

export function forecast(periods: Period[], now: number) {
  const stretches = merge(periods);
  const last = stretches.at(-1);
  if (!last) return null;

  const off = now - last.end;
  if (off <= GAP) {
    const stretchLengths = stretches.slice(1, -1).map((p) => p.end - p.start);
    return estimate(last.start, stretchLengths, now);
  }
  if (off <= BLIP) return null;

  const outages = stretches.slice(1).map((p, i) => p.start - stretches[i].end);
  return estimate(last.end, outages, now);
}

function estimate(from: number, lengths: number[], now: number) {
  const longer = lengths.filter((length) => length > now - from).sort((a, b) => a - b);
  return longer.length ? { at: from + longer[Math.floor(longer.length / 2)] } : null;
}
