import type { Env } from "./env";

export async function send(env: Env, text: string) {
  if (!env.TELEGRAM_TOKEN) return;

  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT, text }),
  });
  if (!response.ok) throw new Error(`Telegram ${response.status}: ${await response.text()}`);
}
