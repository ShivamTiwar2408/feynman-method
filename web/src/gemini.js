// Calls the Gemini API directly from the browser using a key the user pastes
// once and we keep in localStorage. No server, no proxy — fully static-site
// friendly. The key is personal to each visitor and never committed anywhere.

const KEY_STORAGE = "feynman.geminiKey";
const MODEL_STORAGE = "feynman.geminiModel";
const DEFAULT_MODEL = "gemini-2.0-flash";

export function getGeminiKey() {
  return localStorage.getItem(KEY_STORAGE) || "";
}
export function setGeminiKey(key) {
  if (key) localStorage.setItem(KEY_STORAGE, key.trim());
  else localStorage.removeItem(KEY_STORAGE);
}
export function hasGeminiKey() {
  return Boolean(getGeminiKey());
}
export function getModel() {
  return localStorage.getItem(MODEL_STORAGE) || DEFAULT_MODEL;
}
export function setModel(m) {
  localStorage.setItem(MODEL_STORAGE, m || DEFAULT_MODEL);
}

function parseModelJson(text) {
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
    throw new Error("Could not parse JSON from Gemini's response.");
  }
}

export async function geminiJson(system, user) {
  const key = getGeminiKey();
  if (!key) throw new Error("No Gemini key set. Add yours in Settings (top-right).");
  const model = getModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;

  let res;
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
    throw new Error(`Network error calling Gemini: ${e.message}`);
  }

  if (!res.ok) {
    let msg = `Gemini API error (${res.status})`;
    try {
      const body = await res.json();
      const apiMsg = body?.error?.message;
      if (res.status === 429 && /limit: 0/.test(apiMsg || "")) {
        msg = "This Gemini key has no free-tier quota (limit: 0). Use a key from a project with free-tier access.";
      } else if (res.status === 400 || res.status === 403) {
        msg = `Gemini rejected the key (${res.status}). Double-check it: ${apiMsg || ""}`;
      } else if (apiMsg) {
        msg = apiMsg;
      }
    } catch {
      /* ignore parse error, keep generic msg */
    }
    throw new Error(msg);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? "";
  if (!text) {
    const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason;
    throw new Error(`Gemini returned no content${reason ? ` (${reason})` : ""}.`);
  }
  return parseModelJson(text);
}
