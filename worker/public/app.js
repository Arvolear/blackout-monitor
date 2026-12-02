const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const MIN_HISTORY = 3 * DAY;

const time = new Intl.DateTimeFormat("uk-UA", { hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("uk-UA", { day: "2-digit", month: "2-digit" });
const weekday = new Intl.DateTimeFormat("uk-UA", { weekday: "short" });

const $ = (id) => document.getElementById(id);

function duration(ms) {
  const minutes = Math.floor(ms / MINUTE);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return [days && `${days} д`, (days || hours) && `${hours} год`, `${minutes % 60} хв`].filter(Boolean).join(" ");
}

function onTime(periods, from, to) {
  return periods.reduce((sum, p) => sum + Math.max(0, Math.min(p.end, to) - Math.max(p.start, from)), 0);
}

function startOfDay(at, daysAgo = 0) {
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - daysAgo);
  return day.getTime();
}

function renderStatus({ now, on, since }) {
  const known = since !== null;
  document.body.dataset.state = known ? (on ? "on" : "off") : "unknown";
  $("title").textContent = known ? (on ? "Світло є" : "Світла немає") : "Немає даних";
  $("duration").textContent = known ? `вже ${duration(now - since)}` : "";
  $("since").textContent = known ? `з ${time.format(since)}, ${date.format(since)}` : "";
}

function renderForecast({ now, on, since, forecast }) {
  const el = $("forecast");
  el.hidden = since === null;

  if (!forecast) {
    el.textContent = `Прогноз з'явиться після ${MIN_HISTORY / DAY} днів спостережень`;
  } else if (forecast.at === null) {
    el.textContent = on ? "Найближчу добу відключень не очікується" : "Найближчу добу увімкнення не очікується";
  } else {
    const day = startOfDay(forecast.at) === startOfDay(now) ? "" : "завтра ";
    const event = on ? "вимкнення" : "увімкнення";
    el.textContent = `Орієнтовне ${event} ${day}о ${time.format(forecast.at)} · ${Math.round(forecast.chance * 100)}%`;
  }
}

function bar(className, from, to, dayStart) {
  if (to <= from) return "";
  return `<rect class="${className}" x="${(from - dayStart) / MINUTE}" width="${(to - from) / MINUTE}" height="1" />`;
}

function renderChart({ now, periods }) {
  const dataStart = periods[0]?.start ?? now;
  const rows = [];

  for (let i = 0; i < 7; i++) {
    const dayStart = startOfDay(now, i);
    const dayEnd = startOfDay(now, i - 1);
    const width = (dayEnd - dayStart) / MINUTE;
    const known = bar("off", Math.max(dayStart, dataStart), Math.min(dayEnd, now), dayStart);
    const on = periods.map((p) => bar("on", Math.max(dayStart, p.start), Math.min(dayEnd, p.end), dayStart)).join("");
    const grid = [6, 12, 18].map((h) => `<line x1="${h * 60}" x2="${h * 60}" y1="0" y2="1" />`).join("");

    rows.push(`
      <div class="row">
        <span>${weekday.format(dayStart)} ${date.format(dayStart)}</span>
        <svg viewBox="0 0 ${width} 1" preserveAspectRatio="none">${known}${on}${grid}</svg>
      </div>`);
  }

  rows.push(`<div class="row axis"><span></span><div>${[0, 6, 12, 18, 24].map((h) => `<span>${h}</span>`).join("")}</div></div>`);
  $("chart").innerHTML = rows.join("");

  const from = Math.max(now - 7 * DAY, dataStart);
  $("total").textContent = `Без світла за 7 днів: ${duration(now - from - onTime(periods, from, now))}`;
}

async function load() {
  const state = await fetch("/api/state").then((response) => response.json());
  if (state.on) state.periods.at(-1).end = state.now;

  renderStatus(state);
  renderForecast(state);
  renderChart(state);
}

load();
setInterval(load, MINUTE);
