import { periodsSince, recordBeat } from "./db";
import { forecast, status } from "./periods";

interface Env {
  DB: D1Database;
  BEAT_TOKEN: string;
}

const HISTORY = 14 * 86_400_000;

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === "POST" && pathname === "/api/beat") return beat(request, env);
    if (request.method === "GET" && pathname === "/api/state") return state(env);
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;

async function beat(request: Request, env: Env) {
  if (!env.BEAT_TOKEN || request.headers.get("Authorization") !== `Bearer ${env.BEAT_TOKEN}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  await recordBeat(env.DB, Date.now());
  return new Response(null, { status: 204 });
}

async function state(env: Env) {
  const now = Date.now();
  const periods = await periodsSince(env.DB, now - HISTORY);
  return Response.json({ now, ...status(periods, now), periods, forecast: forecast(periods, now) });
}
