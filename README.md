# 🧠 The Feynman Method

A bright, guided web app that runs Richard Feynman's 4-step learning method on any topic in
~20 minutes, powered by Google's Gemini. The whole point: it **forces the retrieval steps** that
reading alone skips — you type your own explanation *before* seeing the answer, get an honest gap
report, and walk away with summary sentences to re-read tomorrow.

**Live:** https://shivamtiwar2408.github.io/feynman-method/ *(after first deploy + setup)*

## The four steps
1. **🗺️ Concept Map** — the 5 load-bearing ideas from your topic.
2. **🧒 12-Year-Old Test** — you write your own plain-English explanation, then compare to a model answer.
3. **🔍 Gap Finder** — a strict-but-kind tutor grades each explanation STRONG/WEAK/WRONG and names the gaps.
4. **🔒 Analogy Lock** — two analogies per idea (and where each breaks) + summary sentences to keep.

## Architecture (static, no server to run)
```
React (Vite, static)  ──►  GitHub Pages          (the app)
        │
        ├──►  Supabase Edge Function "gemini"     (holds GEMINI_API_KEY, proxies Gemini)
        └──►  Supabase Postgres  "sessions"        (saved sessions + summaries)
```
The Gemini key lives only as a **server-side secret in the Edge Function** — it never ships in the
browser bundle.

---

## One-time setup

### 1. Create a Supabase project (~2 min, free)
- Go to https://supabase.com → New project.
- In **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql) to create the `sessions` table.
- In **Project Settings → API**, copy the **Project URL** and the **anon public** key.

### 2. Deploy the Gemini Edge Function
Install the Supabase CLI (`brew install supabase/tap/supabase`), then:
```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase secrets set GEMINI_API_KEY=<your-gemini-key>
# optional: supabase secrets set GEMINI_MODEL=gemini-2.0-flash
supabase functions deploy gemini --no-verify-jwt
```
Get a free Gemini key at https://aistudio.google.com/apikey (it must have free-tier quota).

### 3. Add GitHub secrets for the deploy
Repo → **Settings → Secrets and variables → Actions → New repository secret**:
- `VITE_SUPABASE_URL` — your Project URL
- `VITE_SUPABASE_ANON_KEY` — your anon public key

Then enable Pages: repo → **Settings → Pages → Source: GitHub Actions**.
Push to `main` (or run the workflow manually) and it deploys automatically.

---

## Run locally
```bash
npm install
cp web/.env.example web/.env   # paste your Supabase URL + anon key
npm run dev                    # http://localhost:5180
```
Sessions and Gemini both work locally as long as the Edge Function is deployed (step 2) and
`web/.env` is set.

## Notes
- This is a single-user personal app, so the DB uses an open `anon` RLS policy. To make it
  multi-user, add Supabase Auth and swap the policy in `schema.sql` for one keyed on `auth.uid()`.
- Built on the method popularized by Richard Feynman · retrieval &gt; rereading.
