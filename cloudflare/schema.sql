CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, presenter TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY, room TEXT NOT NULL, variant TEXT NOT NULL, response TEXT
);
CREATE TABLE IF NOT EXISTS impressions (
  room TEXT NOT NULL, id TEXT NOT NULL, response TEXT NOT NULL, PRIMARY KEY (room, id)
);
CREATE INDEX IF NOT EXISTS attempts_room ON attempts (room);
