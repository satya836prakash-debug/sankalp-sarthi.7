const bcrypt = require('bcryptjs');
const { sql, sign } = require('./_lib');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const name = String(req.body?.username || '').trim().toLowerCase();
  const rows = await sql`SELECT * FROM users WHERE username = ${name}`;
  const ok = rows.length && await bcrypt.compare(String(req.body?.password || ''), rows[0].password_hash);
  if (!ok) return res.status(401).json({ error: 'नाम या पासवर्ड गलत है' });
  res.json({ token: sign(rows[0]), username: name });
};
