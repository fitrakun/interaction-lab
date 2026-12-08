export const queries = {
  createRoom: 'INSERT INTO rooms (code, presenter) VALUES (?, ?) ON CONFLICT(code) DO NOTHING RETURNING code',
  room: 'SELECT presenter FROM rooms WHERE code = ?',
  join: `INSERT INTO attempts (id, room, variant)
    SELECT ?, ?, CASE WHEN COUNT(*) % 2 = 0 THEN 'A' ELSE 'B' END FROM attempts WHERE room = ?
    RETURNING variant`,
  saveAttempt: 'UPDATE attempts SET response = COALESCE(response, ?) WHERE room = ? AND id = ? RETURNING id',
  saveImpression: 'INSERT INTO impressions (room, id, response) VALUES (?, ?, ?) ON CONFLICT(room, id) DO NOTHING',
  attempts: 'SELECT variant, response FROM attempts WHERE room = ? AND response IS NOT NULL ORDER BY rowid',
  impressions: 'SELECT response FROM impressions WHERE room = ? ORDER BY rowid',
};
