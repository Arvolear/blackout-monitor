CREATE TABLE periods (
  id INTEGER PRIMARY KEY,
  start_at INTEGER NOT NULL,
  end_at INTEGER NOT NULL
);

CREATE INDEX periods_end_at ON periods (end_at);

CREATE TABLE meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL);
