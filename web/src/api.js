import { supabase, supabaseConfigured, GEMINI_FN } from "./supabase.js";
import {
  conceptMapPrompt,
  modelAnswersPrompt,
  gapFinderPrompt,
  analogyLockPrompt,
} from "./prompts.js";

const NOT_CONFIGURED =
  "Supabase isn't configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (locally in web/.env, or as repo secrets for the deploy).";

// Call the Gemini Edge Function with a prompt; it returns parsed JSON.
async function gemini(system, user) {
  if (!supabaseConfigured) throw new Error(NOT_CONFIGURED);
  const { data, error } = await supabase.functions.invoke(GEMINI_FN, {
    body: { system, user },
  });
  if (error) {
    // Surface the function's own error message when present.
    const detail = await error.context?.text?.().catch(() => null);
    throw new Error(detail || error.message || "Gemini function failed.");
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export const api = {
  configured: () => supabaseConfigured,

  // --- Gemini-backed steps ---
  conceptMap: (topic, sourceText) => {
    const { system, user } = conceptMapPrompt(topic, sourceText);
    return gemini(system, user);
  },
  modelAnswers: (topic, ideas) => {
    const { system, user } = modelAnswersPrompt(topic, ideas);
    return gemini(system, user);
  },
  gapFinder: (topic, ideas, answers) => {
    const { system, user } = gapFinderPrompt(topic, ideas, answers);
    return gemini(system, user);
  },
  analogyLock: (topic, ideas) => {
    const { system, user } = analogyLockPrompt(topic, ideas);
    return gemini(system, user);
  },

  // --- Sessions (Supabase Postgres) ---
  async listSessions() {
    if (!supabaseConfigured) return [];
    const { data, error } = await supabase
      .from("sessions")
      .select("id, topic, created_at, ideas, locks")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((s) => ({
      id: s.id,
      topic: s.topic,
      createdAt: s.created_at,
      ideaCount: s.ideas?.length || 0,
      summaries: (s.locks || []).map((l) => l.summarySentence).filter(Boolean),
    }));
  },

  async getSession(id) {
    const { data, error } = await supabase.from("sessions").select("*").eq("id", id).single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      topic: data.topic,
      ideas: data.ideas || [],
      answers: data.answers || {},
      reports: data.reports || null,
      locks: data.locks || [],
    };
  },

  async saveSession(session) {
    if (!supabaseConfigured) return null;
    const row = {
      topic: session.topic,
      ideas: session.ideas ?? [],
      answers: session.answers ?? {},
      reports: session.reports ?? null,
      locks: session.locks ?? [],
    };
    if (session.id) row.id = session.id;
    const { data, error } = await supabase
      .from("sessions")
      .upsert(row)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async deleteSession(id) {
    const { error } = await supabase.from("sessions").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return { deleted: true };
  },
};
