const { sql, user } = require('./_lib');
module.exports = async (req, res) => {
  const u = user(req);
  if (!u) return res.status(401).json({ error: 'लॉगिन करें' });
  const history = await sql`SELECT query, created_at FROM search_history
    WHERE user_id = ${u.id} ORDER BY created_at DESC LIMIT 50`;
  res.setHeader('Cache-Control', 'no-store');
  res.json({ history });
};
