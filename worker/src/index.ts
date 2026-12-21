import { announceMaintenance, announceOff, announceOn } from "./alerts";
import { getMeta, periodsSince, recordBeat, setMeta } from "./db";
import type { Env } from "./env";
import { forecast, HISTORY, status } from "./periods";

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === "POST" && pathname === "/api/beat") return beat(request, env, ctx);
    if (request.method === "POST" && pathname === "/api/maintenance") return maintenance(request, env);
    if (request.method === "GET" && pathname === "/api/state") return state(env);
    if (request.method === "GET" && pathname === "/") return page(request, env);
    return new Response("Not found", { status: 404 });
  },

  async scheduled(_controller, env) {
    await announceOff(env, Date.now());
  },
} satisfies ExportedHandler<Env>;

function authorized(request: Request, env: Env) {
  return !!env.BEAT_TOKEN && request.headers.get("Authorization") === `Bearer ${env.BEAT_TOKEN}`;
}

async function beat(request: Request, env: Env, ctx: ExecutionContext) {
  if (!authorized(request, env)) return new Response("Unauthorized", { status: 401 });

  const report = await request.text();
  if (report) console.log(report);

  const now = Date.now();
  const previous = await recordBeat(env.DB, now);
  if (previous) ctx.waitUntil(announceOn(env, previous, now));
  return new Response(null, { status: 204 });
}

async function maintenance(request: Request, env: Env) {
  if (!authorized(request, env)) return new Response("Unauthorized", { status: 401 });

  const on = (await request.text()) === "on";
  await setMeta(env.DB, "maintenance", Number(on));
  await announceMaintenance(env, on);
  return new Response(null, { status: 204 });
}

async function page(request: Request, env: Env) {
  const values = { website: env.WEBSITE, channel: env.CHANNEL, github: env.GITHUB };
  const html = await (await env.ASSETS.fetch(request)).text();
  return new Response(
    html.replace(/<(website|channel|github)>/g, (_, name: keyof typeof values) => values[name]),
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

async function state(env: Env) {
  if (await getMeta(env.DB, "maintenance")) return Response.json({ maintenance: true });

  const now = Date.now();
  const periods = await periodsSince(env.DB, now - HISTORY);
  return Response.json({ now, ...status(periods, now), periods, forecast: forecast(periods, now) });
}
