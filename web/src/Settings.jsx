import React, { useState } from "react";
import { getGeminiKey, setGeminiKey, getModel, setModel } from "./gemini.js";

const MODELS = [
  { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash (fast, recommended)" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash (newer)" },
  { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
];

export default function Settings({ open, onClose, onSaved }) {
  const [key, setKey] = useState(getGeminiKey());
  const [model, setModelState] = useState(getModel());
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null); // {ok, msg}

  if (!open) return null;

  function save() {
    setGeminiKey(key);
    setModel(model);
    onSaved?.();
    onClose();
  }

  async function test() {
    setTesting(true);
    setResult(null);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key.trim())}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: "Reply with the single word: ok" }] }] }),
      });
      const data = await res.json();
      if (res.ok && data?.candidates?.length) {
        setResult({ ok: true, msg: "Works! Key is valid and has quota." });
      } else {
        const m = data?.error?.message || `HTTP ${res.status}`;
        const friendly = /limit: 0/.test(m)
          ? "Key is valid but has no free-tier quota (limit: 0). Use a key from a project with free-tier access."
          : m;
        setResult({ ok: false, msg: friendly });
      }
    } catch (e) {
      setResult({ ok: false, msg: e.message });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>⚙️ Settings</h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>

        <p className="muted small">
          Your Gemini key is stored only in this browser (localStorage) and used to call Gemini
          directly. It's never uploaded or committed. Get a free key at{" "}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            aistudio.google.com/apikey
          </a>.
        </p>

        <label className="field">
          <span>Gemini API key</span>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="AIza…"
            autoFocus
          />
        </label>

        <label className="field">
          <span>Model</span>
          <select value={model} onChange={(e) => setModelState(e.target.value)}>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </label>

        {result && (
          <div className={`banner ${result.ok ? "info" : "error"}`}>{result.msg}</div>
        )}

        <div className="actions">
          <button className="ghost" disabled={!key.trim() || testing} onClick={test}>
            {testing ? "Testing…" : "Test key"}
          </button>
          <button className="primary" disabled={!key.trim()} onClick={save}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
