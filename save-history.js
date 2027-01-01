const { sql, user } = require('./_lib');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const u = user(req);
  if (!u) return res.status(401).json({ error: 'लॉगिन करें' });
  const q = String(req.body?.query || '').trim().slice(0, 2000);
  if (q) await sql`INSERT INTO search_history (user_id, query) VALUES (${u.id}, ${q})`;
  res.json({ ok: true });
};
