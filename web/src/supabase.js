import { createClient } from "@supabase/supabase-js";

// These are public, anon-safe values, injected at build time by Vite.
// In GitHub Actions they come from repo secrets/variables (see deploy.yml).
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && anonKey);

export const supabase = supabaseConfigured ? createClient(url, anonKey) : null;

// Name of the Edge Function that proxies Gemini (keeps the API key server-side).
export const GEMINI_FN = "gemini";
