// Calls Gemini or Groq with a 4s timeout and always returns a string.
// Used by backend features that generate text, such as commentary.
import { env } from "./env.js";

const TIMEOUT_MS = 4000;

// Each provider defines its request and how to read the reply
const providers = {
  gemini: {
    model: "gemini-3.5-flash-lite",
    request: (model, prompt, system) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      headers: { "x-goog-api-key": env.llmApiKey },
      body: {
        ...(system && { systemInstruction: { parts: [{ text: system }] } }),
        contents: [{ parts: [{ text: prompt }] }],
      },
    }),
    read: (data) =>
      data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(""),
  },
  groq: {
    model: "openai/gpt-oss-20b",
    request: (model, prompt, system) => ({
      url: "https://api.groq.com/openai/v1/chat/completions",
      headers: { Authorization: `Bearer ${env.llmApiKey}` },
      body: {
        model,
        messages: [
          ...(system ? [{ role: "system", content: system }] : []),
          { role: "user", content: prompt },
        ],
      },
    }),
    read: (data) => data.choices?.[0]?.message?.content,
  },
};

export async function askLLM(prompt, fallback = "", system = "") {
  const provider = providers[env.llmProvider];
  if (!provider || !env.llmApiKey) return fallback; // not configured

  try {
    const model = env.llmModel || provider.model;
    const { url, headers, body } = provider.request(model, prompt, system);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS), // also covers reading the body
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    return provider.read(await response.json())?.trim() || fallback;
  } catch (error) {
    console.warn(`[llm] using fallback: ${error.message}`);
    return fallback; // never let the LLM crash the app
  }
}
