import { getMeta, periodsSince, setMeta, type Row } from "./db";
import type { Env } from "./env";
import { BLIP, HISTORY, merge } from "./periods";
import { send } from "./telegram";

const time = new Intl.DateTimeFormat("uk-UA", { timeZone: "Europe/Kyiv", hour: "2-digit", minute: "2-digit" });

export async function announceOff(env: Env, now: number) {
  if (await getMeta(env.DB, "maintenance")) return;

  const periods = await periodsSince(env.DB, now - HISTORY);
  const last = periods.at(-1);
  if (!last || now - last.end <= BLIP || (await getMeta(env.DB, "announced")) === last.id) return;

  const since = merge(periods).at(-1)!.start;
  await send(env, `🌑 Світло відсутнє з ${time.format(last.end)} · було ${duration(last.end - since)}`);
  await setMeta(env.DB, "announced", last.id);
}

export async function announceOn(env: Env, previous: Row, now: number) {
  if ((await getMeta(env.DB, "announced")) !== previous.id) return;
  await send(env, `💡 Світло зʼявилось о ${time.format(now)} · не було ${duration(now - previous.end)}`);
}

export async function announceMaintenance(env: Env, on: boolean) {
  await send(env, on ? "🛠 Ведуться роботи, сайт тимчасово недоступний" : "✅ Роботи завершено, сайт знову доступний");
}

function duration(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return [days && `${days} д`, (days || hours) && `${hours} год`, `${minutes % 60} хв`].filter(Boolean).join(" ");
}
