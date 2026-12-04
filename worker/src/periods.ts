export interface Period {
  start: number;
  end: number;
}

export const GAP = 60_000;
export const DAY = 86_400_000;

const STEP = 15 * 60_000;
const MIN_HISTORY = 3 * DAY;
const LOOKBACK_DAYS = 14;
const DECAY = 0.8;

export function status(periods: Period[], now: number) {
  const last = periods.at(-1);
  if (!last) return { on: false, since: null };
  return now - last.end <= GAP ? { on: true, since: last.start } : { on: false, since: last.end };
}

export function forecast(periods: Period[], now: number) {
  if (!periods.length || now - periods[0].start < MIN_HISTORY) return null;

  const { on } = status(periods, now);
  for (let at = Math.ceil(now / STEP) * STEP; at <= now + DAY; at += STEP) {
    const chance = on ? offChance(periods, at) : 1 - offChance(periods, at);
    if (chance >= 0.5) return { at, chance };
  }
  return { at: null };
}

function offChance(periods: Period[], at: number) {
  let total = 0;
  let off = 0;
  for (let day = 1; day <= LOOKBACK_DAYS && at - day * DAY >= periods[0].start; day++) {
    const weight = DECAY ** day;
    total += weight;
    if (!isOn(periods, at - day * DAY)) off += weight;
  }
  return off / total;
}

function isOn(periods: Period[], at: number) {
  return periods.some((p) => p.start <= at && at <= p.end);
}
