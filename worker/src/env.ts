export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  WEBSITE: string;
  CHANNEL: string;
  GITHUB: string;
  BEAT_TOKEN: string;
  TELEGRAM_TOKEN?: string;
}
