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

const TITLES = { on: "Світло є", off: "Світла немає", unknown: "Немає даних" };

function renderStatus({ now, on, since }) {
  const known = since !== null;
  const state = known ? (on ? "on" : "off") : "unknown";
  document.body.dataset.state = state;
  $("title").textContent = TITLES[state];
  $("duration").textContent = known ? `вже ${duration(now - since)}` : "";
  $("since").textContent = known ? `з ${time.format(since)}, ${date.format(since)}` : "";
}

function renderMaintenance() {
  document.body.dataset.state = "maintenance";
  $("title").textContent = "Ведуться роботи";
  $("duration").textContent = "Сайт тимчасово недоступний";
  $("since").textContent = "";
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

const AXIS = `<div class="row axis"><span></span><div>${[0, 6, 12, 18, 24].map((h) => `<span>${h}</span>`).join("")}</div></div>`;
const GRID = [6, 12, 18].map((h) => `<line x1="${h * 60}" x2="${h * 60}" y1="0" y2="1" />`).join("");

function dayRow({ now, periods }, daysAgo) {
  const dataStart = periods[0]?.start ?? now;
  const dayStart = startOfDay(now, daysAgo);
  const dayEnd = startOfDay(now, daysAgo - 1);
  const width = (dayEnd - dayStart) / MINUTE;
  const known = bar("off", Math.max(dayStart, dataStart), Math.min(dayEnd, now), dayStart);
  const on = periods.map((p) => bar("on", Math.max(dayStart, p.start), Math.min(dayEnd, p.end), dayStart)).join("");

  return `
    <div class="row">
      <span>${weekday.format(dayStart)} ${date.format(dayStart)}</span>
      <svg viewBox="0 0 ${width} 1" preserveAspectRatio="none">${known}${on}${GRID}</svg>
    </div>`;
}

function offTime({ now, periods }, from, to) {
  const start = Math.max(from, periods[0]?.start ?? now);
  const end = Math.min(to, now);
  return Math.max(0, end - start - onTime(periods, start, end));
}

function renderCharts(state) {
  const today = startOfDay(state.now);
  const week = [1, 2, 3, 4, 5, 6, 7].map((daysAgo) => dayRow(state, daysAgo));

  $("today").innerHTML = dayRow(state, 0) + AXIS;
  $("today-total").textContent = `Без світла сьогодні: ${duration(offTime(state, today, state.now))}`;
  $("week").innerHTML = week.join("") + AXIS;
  $("week-total").textContent = `Без світла за 7 днів: ${duration(offTime(state, startOfDay(state.now, 7), today))}`;
}

const pill = $("updated");
let updatedAt = null;
let offline = false;
let ticker;
let nextLoad;

function updatedText() {
  if (offline) return "Немає зв'язку";
  if (updatedAt === null) return null;
  const seconds = Math.floor((Date.now() - updatedAt) / 1000);
  const ago = seconds < 60 ? `${seconds} с` : `${Math.floor(seconds / 60)} хв`;
  return `Оновлено ${ago} тому`;
}

function renderUpdated() {
  const text = updatedText();
  pill.hidden = text === null;
  if (text) pill.textContent = `${text} ↻`;
}

async function load() {
  clearTimeout(nextLoad);
  pill.disabled = true;
  try {
    const state = await fetch("/api/state").then((response) => response.json());
    if (state.maintenance) {
      renderMaintenance();
    } else {
      if (state.on) state.periods.at(-1).end = state.now;
      renderStatus(state);
      renderForecast(state);
      renderCharts(state);
    }
    updatedAt = Date.now();
    offline = false;
  } catch {
    offline = true;
  } finally {
    pill.disabled = false;
    renderUpdated();
    clearInterval(ticker);
    ticker = setInterval(renderUpdated, 1000);
    nextLoad = setTimeout(load, 30_000);
  }
}

pill.addEventListener("click", load);
load();
