# 🧠 The Feynman Method

A bright, guided web app that runs Richard Feynman's 4-step learning method on any topic in
~20 minutes, powered by Google's Gemini. The whole point: it **forces the retrieval steps** that
reading alone skips — you type your own explanation *before* seeing the answer, get an honest gap
report, and walk away with summary sentences to re-read tomorrow.

**Live:** https://shivamtiwar2408.github.io/feynman-method/

## The four steps
1. **🗺️ Concept Map** — the 5 load-bearing ideas from your topic.
2. **🧒 12-Year-Old Test** — you write your own plain-English explanation, then compare to a model answer.
3. **🔍 Gap Finder** — a strict-but-kind tutor grades each explanation STRONG/WEAK/WRONG and names the gaps.
4. **🔒 Analogy Lock** — two analogies per idea (and where each breaks) + summary sentences to keep.

## Architecture (fully static, lifetime-free, no card)
```
React (Vite, static)  ──►  GitHub Pages              (the app)
        │
        ├──►  Cloud Firestore   (free Spark plan)      saved sessions + summaries
        └──►  Gemini API         called directly with YOUR key
                                  (stored only in your browser's localStorage)
```
- **Storage:** Cloud Firestore on Firebase's free Spark plan — no credit card, and it never pauses.
  Project: `feynman-method-7522`. Access is governed by `firestore.rules`.
- **Gemini key:** you paste your own key once via **⚙️ Settings**; it's saved in `localStorage` and
  used to call Gemini directly from the browser. It is never committed or uploaded anywhere. This
  keeps the whole thing free (no Cloud Functions / Blaze plan needed) and key-leak-proof in a public repo.

## Use it
1. Open the live site (or run locally — see below).
2. Click **⚙️ Settings**, paste a free Gemini key (https://aistudio.google.com/apikey), hit **Test key**, **Save**.
3. Start a session.

> ⚠️ The Gemini key must come from a project with **free-tier quota enabled**. If "Test key" reports
> `limit: 0`, create a key in a *new* project from AI Studio, or enable billing on the existing one.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5180
```
No env file needed — the public Firebase config is in `web/src/firebase.js`. Add your Gemini key
in-app via Settings.

## Deploy
- **The app** auto-deploys to GitHub Pages via `.github/workflows/deploy.yml` on every push to `main`.
  No build secrets required.
- **Firestore rules** deploy with: `firebase deploy --only firestore:rules`.

## Notes
- Single-user personal app, so Firestore rules allow open read/write on the `sessions` collection.
  To make it multi-user, add Firebase Auth and scope the rules to `request.auth.uid`.
- Built on the method popularized by Richard Feynman · retrieval &gt; rereading.
