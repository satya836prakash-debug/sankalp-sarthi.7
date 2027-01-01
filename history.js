const { neon } = require("@neondatabase/serverless");

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const device = String(req.headers["x-device-id"] || "");
  if (!/^[A-Za-z0-9-]{16,64}$/.test(device)) return res.status(400).json({ error: "Bad device id" });

  try {
    const url = (process.env.DATABASE_URL || "").replace(/^postgresql\+psycopg:/, "postgresql:");
    const sql = neon(url);
    await sql`CREATE TABLE IF NOT EXISTS web_study_sessions (
      id BIGSERIAL PRIMARY KEY,
      device_id TEXT NOT NULL,
      minutes INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 720),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;

    if (req.method === "POST") {
      const minutes = Number(req.body && req.body.minutes);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720) {
        return res.status(400).json({ error: "Bad minutes" });
      }
      await sql`INSERT INTO web_study_sessions (device_id, minutes) VALUES (${device}, ${minutes})`;
    }

    const [row] = await sql`SELECT
      COALESCE(SUM(minutes), 0)::int AS total,
      COALESCE(SUM(minutes) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date
        = (now() AT TIME ZONE 'Asia/Kolkata')::date), 0)::int AS today
      FROM web_study_sessions WHERE device_id = ${device}`;
    return res.status(200).json(row);
  } catch (err) {
    console.error("History failed:", err.message);
    return res.status(500).json({ error: "Database error" });
  }
};
