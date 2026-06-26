// Supabase Edge Function: Gemini proxy.
// Holds GEMINI_API_KEY as a server-side secret so the browser never sees it.
// Receives { system, user }, calls Gemini, returns parsed JSON.
//
// Deploy:  supabase functions deploy gemini --no-verify-jwt
// Secret:  supabase secrets set GEMINI_API_KEY=...   (and optionally GEMINI_MODEL)

const MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.0-flash";
const API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function parseModelJson(text: string): unknown {
  let t = text.trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  }
  try {
    return JSON.parse(t);
  } catch {
    const start = t.indexOf("{");
    const end = t.lastIndexOf("}");
    if (start !== -1 && end !== -1) return JSON.parse(t.slice(start, end + 1));
    throw new Error("Could not parse JSON from Gemini response.");
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  if (!API_KEY) {
    return json(
      { error: "GEMINI_API_KEY not set. Run: supabase secrets set GEMINI_API_KEY=..." },
      500,
    );
  }

  let system = "";
  let user = "";
  try {
    const body = await req.json();
    system = body.system ?? "";
    user = body.user ?? "";
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }
  if (!user) return json({ error: "Missing 'user' prompt." }, 400);

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(API_KEY)}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0.7, responseMimeType: "application/json" },
      }),
    });
  } catch (e) {
    return json({ error: `Network error calling Gemini: ${e}` }, 502);
  }

  if (!res.ok) {
    const detail = await res.text();
    return json({ error: `Gemini API error (${res.status})`, detail: detail.slice(0, 500) }, res.status);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p: { text: string }) => p.text).join("") ?? "";
  if (!text) {
    const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason;
    return json({ error: `Gemini returned no content${reason ? ` (${reason})` : ""}.` }, 502);
  }

  try {
    return json(parseModelJson(text));
  } catch (e) {
    return json({ error: String(e) }, 502);
  }
});
