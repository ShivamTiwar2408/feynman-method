// The four Feynman-Method prompts. Each builder returns { system, user } and
// asks Gemini for STRICT JSON so the UI can render structured results.
// (Mirrors what used to live in the Express server; now runs client-side and
// is sent to the Supabase Edge Function proxy.)

const TEACHER_VOICE = `You are a brilliant, plain-spoken tutor running the Feynman Method.
Rules you must always obey:
- No jargon. If you must use a technical word, define it in the same breath.
- Write like you are talking to a smart 16 year old.
- Be concrete. Prefer everyday examples over abstractions.
- Output ONLY valid JSON matching the requested schema. No markdown fences, no prose outside the JSON.`;

export function conceptMapPrompt(topic, sourceText) {
  const src = sourceText?.trim()
    ? `\n\nHere is the source material the learner just read. Base the ideas on THIS text:\n"""\n${sourceText.trim().slice(0, 12000)}\n"""`
    : "";
  return {
    system: TEACHER_VOICE,
    user: `The learner just finished reading about: "${topic}".${src}

Step 1 of the Feynman Method — the Concept Map.
List the 5 most important ideas the learner should fully understand. Most topics have 50 facts; only ~5 are load-bearing. Find those.

Return STRICT JSON:
{
  "topic": "${topic}",
  "ideas": [
    { "id": 1, "name": "short name", "definition": "one sentence, simple English", "whyItMatters": "one sentence on real-world importance", "testQuestion": "the one question they should be able to answer if they truly understand it" }
  ]
}
Exactly 5 ideas, ids 1..5.`,
  };
}

export function modelAnswersPrompt(topic, ideas) {
  return {
    system: TEACHER_VOICE,
    user: `Topic: "${topic}". Step 2 of the Feynman Method — the 12-Year-Old Test.

Here are the 5 ideas:
${JSON.stringify(ideas, null, 2)}

For each idea, write a model explanation a 12 year old would understand, plus one everyday example.

Return STRICT JSON:
{ "models": [ { "id": 1, "name": "...", "twelveYearOld": "...", "everydayExample": "..." } ] }
One per idea, matching ids.`,
  };
}

export function gapFinderPrompt(topic, ideas, learnerAnswers) {
  const answers = ideas
    .map((idea) => `IDEA ${idea.id} — ${idea.name}\nLearner's explanation: ${learnerAnswers[idea.id] ?? "(left blank)"}`)
    .join("\n\n");
  return {
    system: TEACHER_VOICE,
    user: `Topic: "${topic}". Step 3 of the Feynman Method — the Gap Finder.

Play the role of a strict but kind tutor. Here are the learner's own explanations:

${answers}

For each idea, grade it and find the gaps. Be specific and honest — do not be polite for its own sake.

Return STRICT JSON:
{
  "reports": [
    { "id": 1, "name": "...", "verdict": "STRONG" | "WEAK" | "WRONG", "whatWasConfused": "specific gap or empty if STRONG", "correctedVersion": "corrected explanation in 12-year-old words using a DIFFERENT analogy", "followUpQuestion": "one question that proves understanding" }
  ],
  "restudyFirst": { "id": <id of single weakest idea>, "why": "one sentence on why this is the highest-leverage gap" }
}`,
  };
}

export function analogyLockPrompt(topic, ideas) {
  return {
    system: TEACHER_VOICE,
    user: `Topic: "${topic}". Step 4 of the Feynman Method — the Analogy Lock.

Here are the 5 ideas:
${JSON.stringify(ideas, null, 2)}

For each idea, build two analogies. Crucially, show where each analogy BREAKS DOWN — every analogy fails somewhere, and naming the limit stops the learner carrying a wrong mental picture.

Return STRICT JSON:
{
  "locks": [
    { "id": 1, "name": "...", "everydayAnalogy": { "analogy": "from cooking/driving/sports/weather/family/money", "whereItWorks": "...", "whereItBreaks": "..." }, "adultAnalogy": { "analogy": "from a job/phone/money/time", "whereItWorks": "...", "whereItBreaks": "..." }, "summarySentence": "the one sentence to write down and re-read tomorrow morning" }
  ]
}
One per idea.`,
  };
}
