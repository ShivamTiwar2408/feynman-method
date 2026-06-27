import React from "react";

const STEPS = [
  { n: 1, emoji: "🗺️", title: "Concept Map", text: "Pull the 5 load-bearing ideas out of your topic — the ones that actually matter." },
  { n: 2, emoji: "🧒", title: "12-Year-Old Test", text: "You explain each idea in plain words first. This is the moment learning happens." },
  { n: 3, emoji: "🔍", title: "Gap Finder", text: "A strict-but-kind tutor grades you and names exactly where your understanding broke." },
  { n: 4, emoji: "🔒", title: "Analogy Lock", text: "Anchor each idea to your own life, then keep one summary sentence to re-read tomorrow." },
];

const SCIENCE = [
  { stat: "80%", label: "forgotten in 31 days", note: "The Ebbinghaus forgetting curve — without active recall, most of what you read is gone within a month." },
  { stat: "+10–20%", label: "from teaching it", note: "The Protégé Effect (Koh, 2018): explaining material beats only studying it." },
  { stat: "20 min", label: "per topic", note: "Four rounds of active retrieval — more real learning than most online courses." },
];

function timeAgo(iso) {
  if (!iso) return "";
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return `${Math.floor(d / 86400)}d ago`;
}

export default function Intro({ keyOk, library, onStart, onOpen, onDelete, onSettings }) {
  return (
    <div className="intro">
      <div className="topnav">
        <button className="link" onClick={onSettings}>⚙️ Settings</button>
      </div>
      <section className="hero-wrap">
        <div className="hero-glow" />
        <span className="kicker">The Feynman Method</span>
        <h1 className="hero-title">
          You forget <span className="hl">90%</span> of what you read.<br />Let's fix that.
        </h1>
        <p className="hero-sub">
          Reading is proof of attention. Explaining is proof of understanding. This app walks you
          through Feynman's 4-step method so knowledge actually <em>sticks</em> — in about 20 minutes.
        </p>
        <button className="primary big glow-btn" onClick={onStart}>Start a session →</button>
        {!keyOk && (
          <p className="hero-note">
            ⚠️ Add your free Gemini key first — click <strong>⚙️ Settings</strong> (top-right).{" "}
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get one here</a>.
          </p>
        )}
      </section>

      <section className="steps-row">
        {STEPS.map((s) => (
          <div key={s.n} className="step-card pop">
            <div className="step-emoji">{s.emoji}</div>
            <div className="step-n">Step {s.n}</div>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        ))}
      </section>

      <section className="science">
        <h2 className="section-title">Why it works — the science 🔬</h2>
        <div className="science-row">
          {SCIENCE.map((s, i) => (
            <div key={i} className="science-card pop">
              <div className="science-stat">{s.stat}</div>
              <div className="science-label">{s.label}</div>
              <p className="science-note">{s.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="library">
        <h2 className="section-title">Your saved sessions 📚</h2>
        {library.length === 0 ? (
          <p className="muted empty">No sessions yet. Your finished topics will live here so you can re-read the summaries any morning.</p>
        ) : (
          <div className="lib-grid">
            {library.map((s) => (
              <div key={s.id} className="lib-card pop">
                <div className="lib-head">
                  <h3>{s.topic || "Untitled"}</h3>
                  <button className="lib-del" title="Delete" onClick={() => onDelete(s.id)}>✕</button>
                </div>
                <div className="lib-meta">
                  {s.ideaCount} ideas · {s.summaries.length ? `${s.summaries.length} summaries` : "in progress"} · {timeAgo(s.createdAt)}
                </div>
                {s.summaries[0] && <p className="lib-summary">🔒 {s.summaries[0]}</p>}
                <button className="ghost full" onClick={() => onOpen(s.id)}>Open →</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="foot">
        Based on the method popularized by Richard Feynman · powered by Gemini · saved locally on your machine.
      </footer>
    </div>
  );
}
