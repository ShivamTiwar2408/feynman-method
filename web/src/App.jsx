import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import Intro from "./Intro.jsx";
import Settings from "./Settings.jsx";

const STEPS = [
  { key: "map", label: "Concept Map", num: 1 },
  { key: "teach", label: "12-Year-Old Test", num: 2 },
  { key: "gaps", label: "Gap Finder", num: 3 },
  { key: "lock", label: "Analogy Lock", num: 4 },
];

export default function App() {
  const [view, setView] = useState("intro"); // intro | session
  const [step, setStep] = useState("setup"); // setup | map | teach | gaps | lock
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [topic, setTopic] = useState("");
  const [sourceText, setSourceText] = useState("");

  const [sessionId, setSessionId] = useState(null);
  const [ideas, setIdeas] = useState([]);
  const [models, setModels] = useState([]);
  const [answers, setAnswers] = useState({});
  const [reports, setReports] = useState(null);
  const [locks, setLocks] = useState([]);

  const [keyOk, setKeyOk] = useState(true);
  const [library, setLibrary] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    setKeyOk(api.configured());
    refreshLibrary();
  }, []);

  function refreshLibrary() {
    api.listSessions().then(setLibrary).catch(() => {});
  }

  function run(fn) {
    return async () => {
      setError("");
      setLoading(true);
      try {
        await fn();
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
  }

  // Persist whatever we have so far. Returns the saved doc id.
  async function persist(extra = {}) {
    try {
      const doc = await api.saveSession({
        id: sessionId,
        topic,
        ideas,
        answers,
        reports,
        locks,
        ...extra,
      });
      if (doc?.id && !sessionId) setSessionId(doc.id);
      refreshLibrary();
      return doc?.id;
    } catch {
      /* non-fatal — keep the session usable even if save fails */
    }
  }

  function resetSession() {
    setSessionId(null);
    setIdeas([]); setModels([]); setAnswers({}); setReports(null); setLocks([]);
    setTopic(""); setSourceText("");
    setStep("setup");
  }

  function beginNew() {
    resetSession();
    setView("session");
  }

  const startSession = run(async () => {
    const data = await api.conceptMap(topic.trim(), sourceText);
    const freshIdeas = data.ideas || [];
    setIdeas(freshIdeas);
    setModels([]); setAnswers({}); setReports(null); setLocks([]);
    setStep("map");
    // first save creates the doc
    const doc = await api.saveSession({ topic, ideas: freshIdeas });
    if (doc?.id) setSessionId(doc.id);
    refreshLibrary();
  });

  const goTeach = run(async () => {
    const data = await api.modelAnswers(topic, ideas);
    setModels(data.models || []);
    setStep("teach");
  });

  const goGaps = run(async () => {
    const data = await api.gapFinder(topic, ideas, answers);
    setReports(data);
    setStep("gaps");
    await persist({ answers, reports: data });
  });

  const goLock = run(async () => {
    const data = await api.analogyLock(topic, ideas);
    setLocks(data.locks || []);
    setStep("lock");
    await persist({ locks: data.locks || [] });
  });

  async function openSaved(id) {
    setError(""); setLoading(true);
    try {
      const s = await api.getSession(id);
      setSessionId(s.id);
      setTopic(s.topic || "");
      setIdeas(s.ideas || []);
      setAnswers(s.answers || {});
      setReports(s.reports || null);
      setModels([]);
      setLocks(s.locks || []);
      // jump to the furthest completed step
      if (s.locks?.length) setStep("lock");
      else if (s.reports) setStep("gaps");
      else if (Object.keys(s.answers || {}).length) setStep("teach");
      else setStep("map");
      setView("session");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function removeSaved(id) {
    await api.deleteSession(id).catch(() => {});
    refreshLibrary();
  }

  const allAnswered =
    ideas.length > 0 && ideas.every((i) => (answers[i.id] || "").trim().length > 0);

  const settingsModal = (
    <Settings
      open={settingsOpen}
      onClose={() => setSettingsOpen(false)}
      onSaved={() => setKeyOk(api.configured())}
    />
  );

  if (view === "intro") {
    return (
      <>
        <Intro
          keyOk={keyOk}
          library={library}
          onStart={beginNew}
          onOpen={openSaved}
          onDelete={removeSaved}
          onSettings={() => setSettingsOpen(true)}
        />
        {settingsModal}
      </>
    );
  }

  return (
    <div className="app">
      <header className="bar">
        <button className="link" onClick={() => { refreshLibrary(); setView("intro"); }}>
          ← Home
        </button>
        <span className="bar-topic">{topic ? `🧠 ${topic}` : "New session"}</span>
        <span className="bar-spacer" />
        <button className="link" onClick={() => setSettingsOpen(true)}>⚙️ Settings</button>
      </header>

      <Stepper step={step} ideasReady={ideas.length > 0} reports={reports} locks={locks} />

      {!keyOk && (
        <div className="banner warn">
          No Gemini key set. Click <strong>⚙️ Settings</strong> to add yours (stored only in this
          browser). Free key at{" "}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            aistudio.google.com/apikey
          </a>.
        </div>
      )}
      {error && <div className="banner error">{error}</div>}
      {loading && <div className="banner info">✨ Thinking… asking Gemini.</div>}

      <main>
        {step === "setup" && (
          <Setup {...{ topic, setTopic, sourceText, setSourceText, onStart: startSession, loading }} />
        )}
        {step === "map" && <ConceptMap ideas={ideas} onNext={goTeach} loading={loading} />}
        {step === "teach" && (
          <TwelveYearOld {...{ ideas, models, answers, setAnswers, allAnswered, onNext: goGaps, loading }} />
        )}
        {step === "gaps" && reports && (
          <GapFinder ideas={ideas} reports={reports} onNext={goLock} loading={loading} />
        )}
        {step === "lock" && (
          <AnalogyLock locks={locks} topic={topic} onRestart={() => setView("intro")} />
        )}
      </main>

      <footer className="foot">Retrieval beats rereading · your sessions are saved automatically.</footer>
      {settingsModal}
    </div>
  );
}

function Stepper({ step, ideasReady, reports, locks }) {
  const currentNum = { setup: 0, map: 1, teach: 2, gaps: 3, lock: 4 }[step] ?? 0;
  return (
    <nav className="stepper">
      {STEPS.map((s) => {
        const active = currentNum === s.num;
        const done = currentNum > s.num && ideasReady;
        return (
          <div key={s.key} className={`pip ${active ? "active" : ""} ${done ? "done" : ""}`}>
            <span className="pip-num">{done ? "✓" : s.num}</span>
            <span className="pip-label">{s.label}</span>
          </div>
        );
      })}
    </nav>
  );
}

function Setup({ topic, setTopic, sourceText, setSourceText, onStart, loading }) {
  return (
    <section className="card pop">
      <h2>What do you want to actually remember? 🎯</h2>
      <p className="muted">
        Name a topic you just read about. Optionally paste the source and the 5 ideas get pulled
        straight from it.
      </p>
      <label className="field">
        <span>Topic</span>
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. The forgetting curve, RAG, options pricing…"
          onKeyDown={(e) => e.key === "Enter" && topic.trim() && onStart()}
          autoFocus
        />
      </label>
      <label className="field">
        <span>Source text (optional)</span>
        <textarea
          rows={6}
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder="Paste the article, chapter, or notes here to ground the 5 ideas in your actual source…"
        />
      </label>
      <button className="primary big" disabled={loading || !topic.trim()} onClick={onStart}>
        Build my concept map →
      </button>
    </section>
  );
}

function ConceptMap({ ideas, onNext, loading }) {
  return (
    <section>
      <StepHeader n={1} title="The Concept Map" sub="Most topics have 50 facts. Only ~5 are load-bearing. Here they are." />
      <div className="grid">
        {ideas.map((idea) => (
          <article key={idea.id} className="card idea pop">
            <div className="idea-head">
              <span className="badge">{idea.id}</span>
              <h3>{idea.name}</h3>
            </div>
            <p className="def">{idea.definition}</p>
            <p className="why"><strong>Why it matters:</strong> {idea.whyItMatters}</p>
            <p className="q"><strong>Can you answer?</strong> {idea.testQuestion}</p>
          </article>
        ))}
      </div>
      <div className="actions">
        <button className="primary" disabled={loading} onClick={onNext}>
          Next: try explaining these yourself →
        </button>
      </div>
    </section>
  );
}

function TwelveYearOld({ ideas, models, answers, setAnswers, allAnswered, onNext, loading }) {
  const [revealed, setRevealed] = useState({});
  return (
    <section>
      <StepHeader n={2} title="The 12-Year-Old Test"
        sub="This is where learning actually happens. Write your own version first, in plain words, before peeking. Typing is the whole point." />
      <div className="stack">
        {ideas.map((idea) => {
          const model = models.find((m) => m.id === idea.id);
          const show = revealed[idea.id];
          return (
            <article key={idea.id} className="card pop">
              <div className="idea-head">
                <span className="badge">{idea.id}</span>
                <h3>{idea.name}</h3>
              </div>
              <p className="muted small">{idea.testQuestion}</p>
              <textarea
                rows={4}
                value={answers[idea.id] || ""}
                onChange={(e) => setAnswers({ ...answers, [idea.id]: e.target.value })}
                placeholder="Explain it like you're teaching a 12 year old…"
              />
              <button className="ghost" onClick={() => setRevealed({ ...revealed, [idea.id]: !show })}>
                {show ? "Hide" : "Reveal"} model answer
              </button>
              {show && model && (
                <div className="model">
                  <p>{model.twelveYearOld}</p>
                  <p className="example"><strong>Everyday example:</strong> {model.everydayExample}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
      <div className="actions">
        {!allAnswered && <span className="muted small">Write something for all 5 to continue.</span>}
        <button className="primary" disabled={loading || !allAnswered} onClick={onNext}>
          Grade my explanations →
        </button>
      </div>
    </section>
  );
}

const VERDICT_CLASS = { STRONG: "v-strong", WEAK: "v-weak", WRONG: "v-wrong" };

function GapFinder({ ideas, reports, onNext, loading }) {
  const restudy = reports.restudyFirst;
  const restudyIdea = ideas.find((i) => i.id === restudy?.id);
  return (
    <section>
      <StepHeader n={3} title="The Gap Finder" sub="An honest report card on your own thinking." />
      {restudyIdea && (
        <div className="banner restudy">
          <strong>Restudy this first:</strong> {restudyIdea.name} — {restudy.why}
        </div>
      )}
      <div className="stack">
        {reports.reports.map((r) => (
          <article key={r.id} className="card pop">
            <div className="idea-head">
              <span className="badge">{r.id}</span>
              <h3>{r.name}</h3>
              <span className={`verdict ${VERDICT_CLASS[r.verdict] || ""}`}>{r.verdict}</span>
            </div>
            {r.whatWasConfused && (
              <p className="confused"><strong>What tripped you up:</strong> {r.whatWasConfused}</p>
            )}
            <p className="corrected"><strong>Corrected:</strong> {r.correctedVersion}</p>
            <p className="q"><strong>Prove it:</strong> {r.followUpQuestion}</p>
          </article>
        ))}
      </div>
      <div className="actions">
        <button className="primary" disabled={loading} onClick={onNext}>
          Lock it in with analogies →
        </button>
      </div>
    </section>
  );
}

function AnalogyLock({ locks, topic, onRestart }) {
  const summaries = locks.map((l) => l.summarySentence).filter(Boolean);
  function copySummaries() {
    const text = `Feynman summary — ${topic}\n\n` + summaries.map((s, i) => `${i + 1}. ${s}`).join("\n");
    navigator.clipboard?.writeText(text);
  }
  return (
    <section>
      <StepHeader n={4} title="The Analogy Lock"
        sub="Two anchors per idea — and where each one breaks, so you don't carry a wrong picture." />
      <div className="stack">
        {locks.map((l) => (
          <article key={l.id} className="card pop">
            <div className="idea-head">
              <span className="badge">{l.id}</span>
              <h3>{l.name}</h3>
            </div>
            <Analogy title="Everyday" a={l.everydayAnalogy} />
            <Analogy title="Adult life" a={l.adultAnalogy} />
            <p className="summary">🔒 {l.summarySentence}</p>
          </article>
        ))}
      </div>
      <div className="card summary-card pop">
        <h3>🌅 Re-read these tomorrow morning</h3>
        <ol>{summaries.map((s, i) => <li key={i}>{s}</li>)}</ol>
        <div className="actions">
          <button className="ghost" onClick={copySummaries}>Copy summaries</button>
          <button className="primary" onClick={onRestart}>Done — back home</button>
        </div>
      </div>
    </section>
  );
}

function Analogy({ title, a }) {
  if (!a) return null;
  return (
    <div className="analogy">
      <p className="analogy-title">{title}: {a.analogy}</p>
      <p className="small"><strong>Works:</strong> {a.whereItWorks}</p>
      <p className="small breaks"><strong>Breaks:</strong> {a.whereItBreaks}</p>
    </div>
  );
}

function StepHeader({ n, title, sub }) {
  return (
    <div className="step-header">
      <h2 className="step-title"><span className="step-chip">Step {n}</span> {title}</h2>
      <p className="muted">{sub}</p>
    </div>
  );
}
