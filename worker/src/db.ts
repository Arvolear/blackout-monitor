import { GAP, type Period } from "./periods";

export interface Row extends Period {
  id: number;
}

export function lastPeriod(db: D1Database) {
  return db.prepare('SELECT id, start_at AS start, end_at AS "end" FROM periods ORDER BY id DESC LIMIT 1').first<Row>();
}

export async function recordBeat(db: D1Database, now: number) {
  const last = await lastPeriod(db);
  if (last && now - last.end <= GAP) {
    await db.prepare("UPDATE periods SET end_at = ? WHERE id = ?").bind(now, last.id).run();
    return null;
  }
  await db.prepare("INSERT INTO periods (start_at, end_at) VALUES (?, ?)").bind(now, now).run();
  return last;
}

export async function periodsSince(db: D1Database, from: number) {
  const { results } = await db
    .prepare('SELECT start_at AS start, end_at AS "end" FROM periods WHERE end_at >= ? ORDER BY start_at')
    .bind(from)
    .all<Period>();
  return results;
}

export async function getMeta(db: D1Database, key: string) {
  const row = await db.prepare("SELECT value FROM meta WHERE key = ?").bind(key).first<{ value: number }>();
  return row?.value ?? null;
}

export async function setMeta(db: D1Database, key: string, value: number) {
  await db
    .prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
    .bind(key, value)
    .run();
}
