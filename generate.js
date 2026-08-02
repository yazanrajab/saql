// وظيفة خادم صغيرة تعمل على Vercel.
// دورها: تستقبل الطلب من الصفحة، تضيف مفتاح الـ API سرّاً، وتتصل بـ Anthropic.
// المستخدم لا يرى المفتاح أبداً — يبقى محفوظاً على الخادم في متغيّر بيئة.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "الطريقة غير مسموحة." });
  }

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "لم يتم ضبط مفتاح الـ API على الخادم بعد." });
  }

  try {
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    const system = body && body.system;
    const user = body && body.user;
    if (!system || !user) {
      return res.status(400).json({ error: "الطلب غير مكتمل." });
    }

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        // ▼▼ لتغيير النموذج (أرخص أو أحدث) عدّل هذا السطر وحده ▼▼
        //   الأرخص: "claude-haiku-4-5"   |   الأحدث/الأقوى: "claude-sonnet-5"
        model: "claude-sonnet-4-5",
        // ▲▲ ————————————————————————————————————— ▲▲
        max_tokens: 1200,
        system: String(system).slice(0, 4000),
        messages: [{ role: "user", content: String(user).slice(0, 6000) }],
      }),
    });

    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({ error: (data && data.error && data.error.message) || "خطأ من الخدمة." });
    }

    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: "خطأ في الخادم، حاول مجدداً." });
  }
}
