// Answers a question about the current innings using only stored stats.
// Used by ask.routes.js.
import { askLLM } from "../../config/llm.js";
import { Match } from "../../models/Match.js";
import { extractStats } from "./statsExtractor.js";

const SYSTEM =
  "Use ONLY the provided JSON. Never invent, estimate, or calculate unseen stats. " +
  "If the answer is not in the JSON, reply that the stored match data does not contain that information.";

const UNAVAILABLE = "The assistant is unavailable right now. Please try again.";

export async function answerQuestion(matchId, question) {
  const match = await Match.findOne({ matchId }).lean();
  if (!match) throw Object.assign(new Error("Match not found"), { status: 404 });

  // The model sees these stats and the question, nothing else
  const stats = await extractStats(matchId, match.currentInnings);
  const prompt = `JSON: ${JSON.stringify(stats)}\nQuestion: ${JSON.stringify(question)}`;
  return askLLM(prompt, UNAVAILABLE, SYSTEM);
}
