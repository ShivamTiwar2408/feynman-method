import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase.js";
import { geminiJson, hasGeminiKey } from "./gemini.js";
import {
  conceptMapPrompt,
  modelAnswersPrompt,
  gapFinderPrompt,
  analogyLockPrompt,
} from "./prompts.js";

const COL = "sessions";

export const api = {
  configured: () => hasGeminiKey(),

  // --- Gemini-backed steps ---
  conceptMap: (topic, sourceText) => {
    const { system, user } = conceptMapPrompt(topic, sourceText);
    return geminiJson(system, user);
  },
  modelAnswers: (topic, ideas) => {
    const { system, user } = modelAnswersPrompt(topic, ideas);
    return geminiJson(system, user);
  },
  gapFinder: (topic, ideas, answers) => {
    const { system, user } = gapFinderPrompt(topic, ideas, answers);
    return geminiJson(system, user);
  },
  analogyLock: (topic, ideas) => {
    const { system, user } = analogyLockPrompt(topic, ideas);
    return geminiJson(system, user);
  },

  // --- Sessions (Firestore) ---
  async listSessions() {
    const q = query(collection(db, COL), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const s = d.data();
      return {
        id: d.id,
        topic: s.topic,
        createdAt: s.createdAt?.toDate?.()?.toISOString?.() || null,
        ideaCount: s.ideas?.length || 0,
        summaries: (s.locks || []).map((l) => l.summarySentence).filter(Boolean),
      };
    });
  },

  async getSession(id) {
    const snap = await getDoc(doc(db, COL, id));
    if (!snap.exists()) throw new Error("Session not found.");
    const s = snap.data();
    return {
      id: snap.id,
      topic: s.topic || "",
      ideas: s.ideas || [],
      answers: s.answers || {},
      reports: s.reports || null,
      locks: s.locks || [],
    };
  },

  async saveSession(session) {
    const payload = {
      topic: session.topic ?? "",
      ideas: session.ideas ?? [],
      answers: session.answers ?? {},
      reports: session.reports ?? null,
      locks: session.locks ?? [],
      updatedAt: serverTimestamp(),
    };
    if (session.id) {
      await setDoc(doc(db, COL, session.id), payload, { merge: true });
      return { id: session.id };
    }
    const ref = await addDoc(collection(db, COL), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { id: ref.id };
  },

  async deleteSession(id) {
    await deleteDoc(doc(db, COL, id));
    return { deleted: true };
  },
};
