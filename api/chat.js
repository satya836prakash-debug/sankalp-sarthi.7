const MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

const SYSTEM = "You are Sankalp Sarthi, a friendly tutor for Indian students of class 10, class 12 and college. Answer study doubts simply and correctly. Help with government scholarships, jobs and internships, and say to verify details on the official site. Reply in the same language the student uses (Hindi, Hinglish or English). Keep answers short and clear.";

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST" });
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY is not set on the server" });

  const body = typeof req.body === "string" ? safeParse(req.body) : req.body || {};
  const message = String(body.message || "").trim().slice(0, 2000);
  if (!message) return res.status(400).json({ error: "Empty message" });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: { maxOutputTokens: 600, temperature: 0.5 }
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data.error?.message || "Gemini request failed" });
    const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
    return res.status(200).json({ reply: reply || "माफ़ कीजिए, जवाब नहीं मिला। दोबारा पूछिए।" });
  } catch (err) {
    return res.status(500).json({ error: "Server error" });
  }
};

function safeParse(text) {
  try { return JSON.parse(text); } catch { return {}; }
}