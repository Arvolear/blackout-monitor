const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const now = Date.now();
const midnight = new Date().setHours(0, 0, 0, 0);
const jitter = () => Math.round((Math.random() - 0.5) * 40 * 60_000);

const outages = [];
for (let day = -14; day <= 0; day++) {
  for (const hour of [6, 16]) {
    const start = midnight + day * DAY + hour * HOUR + jitter();
    outages.push([start, start + 4 * HOUR + jitter()]);
  }
}

const rows = [];
let start = midnight - 14 * DAY;
for (const [offStart, offEnd] of outages) {
  if (offStart > now) break;
  if (offStart > start) rows.push(`(${start}, ${offStart})`);
  start = offEnd;
}
if (start < now) rows.push(`(${start}, ${now})`);

console.log("DELETE FROM periods;");
console.log(`INSERT INTO periods (start_at, end_at) VALUES\n${rows.join(",\n")};`);
