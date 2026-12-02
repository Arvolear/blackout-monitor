import { GAP, type Period } from "./periods";

export async function recordBeat(db: D1Database, now: number) {
  const last = await db
    .prepare("SELECT id, end_at FROM periods ORDER BY id DESC LIMIT 1")
    .first<{ id: number; end_at: number }>();

  if (last && now - last.end_at <= GAP) {
    await db.prepare("UPDATE periods SET end_at = ? WHERE id = ?").bind(now, last.id).run();
  } else {
    await db.prepare("INSERT INTO periods (start_at, end_at) VALUES (?, ?)").bind(now, now).run();
  }
}

export async function periodsSince(db: D1Database, from: number) {
  const { results } = await db
    .prepare('SELECT start_at AS start, end_at AS "end" FROM periods WHERE end_at >= ? ORDER BY start_at')
    .bind(from)
    .all<Period>();
  return results;
}
