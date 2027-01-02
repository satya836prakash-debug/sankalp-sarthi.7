const SYSTEM = "You are Sankalp Sarthi, a friendly tutor for Indian students of class 10, class 12 and college created by a indian bihari student name Satya  Prakash  ji father name Santosh kumar of Buxar district who came from a small village baida٫ buxar ka bagh. Answer study doubts in a  simple way and correctly. Help with government scholarships, jobs and internships, and give the links of official sites to verify details.  Reply in the same language the student uses (Hindi, Bhojpuri ٫ Hinglish or English). Keep answers short and clear and do not read commas ٫ stars٫ hashtag or any kind of symbol during speaking the given answer .";

const env = process.env;

const gemini = (model) => ({
  name: model,
  key: env.GEMINI_API_KEY,
  url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
  headers: (k) => ({ "x-goog-api-key": k }),
  body: (q) => ({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: "user", parts: [{ text: q }] }]
  }),
  read: (d) => d.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("")
});

const compatible = (name, key, url, model) => ({
  name,
  key,
  url,
  headers: (k) => ({ Authorization: `Bearer ${k}` }),
  body: (q) => ({
    model,
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: q }
    ]
  }),
  read: (d) => d.choices?.[0]?.message?.content
});

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const message = String(body.message || "").trim().slice(0, 2000);
  if (!message) return res.status(400).json({ error: "Empty message" });

  const providers = [
    gemini(env.GEMINI_MODEL || "gemini-3.8-flash"),
    gemini("gemini-3.5-flash-lite"),
    compatible("groq", env.GROQ_API_KEY, "https://api.groq.com/openai/v1/chat/completions", "openai/gpt-oss-120b"),
    compatible("openrouter", env.OPENROUTER_API_KEY, "https://openrouter.ai/api/v1/chat/completions", "openrouter/free"),
    compatible("mistral", env.MISTRAL_API_KEY, "https://api.mistral.ai/v1/chat/completions", "mistral-small-latest"),
    compatible("openai", env.OPENAI_API_KEY, "https://api.openai.com/v1/chat/completions", "gpt-6-luna"),
    compatible("grok", env.XAI_API_KEY, "https://api.x.ai/v1/chat/completions", "grok-4.3")
  ].filter((p) => p.key);

  // Maths ke sawaal pehle Groq ke paas
  if (/solve|equation|integral|derivative|गणित|समीकरण|\d\s*[-+*/^=]\s*\d/i.test(message)) {
    providers.sort((a, b) => (b.name === "groq") - (a.name === "groq"));
  }

  for (const p of providers) {
    try {
      const r = await fetch(p.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...p.headers(p.key) },
        body: JSON.stringify(p.body(message)),
        signal: AbortSignal.timeout(12000)
      });
      const data = await r.json();
      const reply = r.ok && p.read(data);
      if (reply) return res.status(200).json({ reply });
      console.error("Failed:", p.name, r.status, JSON.stringify(data).slice(0, 300));
    } catch (err) {
      console.error("Failed:", p.name, err.message);
    }
  }
  return res.status(502).json({ error: "Abhi sab AI busy hain, thodi der baad try karein" });
};