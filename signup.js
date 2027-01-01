const bcrypt = require('bcryptjs');
const { sql, sign } = require('./_lib');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const name = String(req.body?.username || '').trim().toLowerCase();
  const pass = String(req.body?.password || '');
  if (name.length < 3 || name.length > 30 || pass.length < 8)
    return res.status(400).json({ error: 'नाम 3-30 अक्षर और पासवर्ड कम से कम 8 अक्षर का रखें' });
  const hash = await bcrypt.hash(pass, 10);
  const rows = await sql`INSERT INTO users (username, password_hash) VALUES (${name}, ${hash})
    ON CONFLICT (username) DO NOTHING RETURNING id, username`;
  if (!rows.length) return res.status(409).json({ error: 'यह नाम पहले से लिया हुआ है' });
  res.json({ token: sign(rows[0]), username: name });
};
