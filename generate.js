// وظيفة خادم محمية تعمل على Vercel.
// دورها: تستقبل الطلب من الصفحة، تتحقّق منه، تضيف مفتاح الـ API سرّاً، وتتصل بـ Anthropic.
// المستخدم لا يرى المفتاح أبداً — يبقى محفوظاً على الخادم في متغيّر بيئة.

// --- تحديد معدّل الطلبات (Rate limiting) ---
// ذاكرة مؤقتة بسيطة لكل عنوان IP. تُصفّر عند إعادة تشغيل الوظيفة.
// كافية لصدّ الاستنزاف السريع في MVP. للحماية القوية لاحقاً استخدم Upstash/Redis.
const HITS = new Map();
const WINDOW_MS = 60 * 1000;   // نافذة زمنية: دقيقة واحدة
const MAX_HITS = 15;           // أقصى عدد طلبات لكل IP في الدقيقة

function rateLimited(ip) {
  const now = Date.now();
  const rec = HITS.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    HITS.set(ip, { start: now, count: 1 });
    return false;
  }
  rec.count++;
  return rec.count > MAX_HITS;
}
// تنظيف دوري بسيط حتى لا تكبر الذاكرة
setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of HITS) if (now - rec.start > WINDOW_MS) HITS.delete(ip);
}, WINDOW_MS).unref?.();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "الطريقة غير مسموحة." });
  }

  // --- 1) التحقّق من المصدر: يجب أن يأتي الطلب من موقعك نفسه ---
  const host = req.headers["host"] || "";
  const origin = req.headers["origin"] || "";
  const referer = req.headers["referer"] || "";
  const src = origin || referer;
  // نسمح فقط بالطلبات التي مصدرها نفس نطاق الموقع (host).
  // هذا يمنع المواقع الأخرى من استدعاء نقطتك واستهلاك رصيدك.
  if (src && host && !src.includes(host)) {
    return res.status(403).json({ error: "مصدر غير مصرّح به." });
  }

  // --- 2) تحديد معدّل الطلبات لكل زائر ---
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) {
    return res.status(429).json({ error: "طلبات كثيرة جداً. انتظر قليلاً ثم حاول مجدداً." });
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
        max_tokens: 2048,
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
