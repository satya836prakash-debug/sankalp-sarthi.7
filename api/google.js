// GitHub mein ise api/google.js naam se rakhein
module.exports = async (req, res) => {
  const id = process.env.GOOGLE_CLIENT_ID;
  if (req.method === 'GET') return res.json({ clientId: id || null });
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(req.body?.credential || ''));
  const d = await r.json();
  if (!id || !r.ok || d.aud !== id || d.email_verified !== 'true') return res.status(401).json({ error: 'Google login nahi hua' });
  res.json({ email: d.email, name: d.name });
};
