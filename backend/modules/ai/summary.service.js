// Creates three highlights when an innings ends, saves and broadcasts them.
// Called by server.js from the simulator's innings-end hook.
import { askLLM } from "../../config/llm.js";
import { Match } from "../../models/Match.js";
import { extractStats } from "./statsExtractor.js";

const SYSTEM =
  "Using ONLY the provided JSON, write exactly 3 short innings highlights, one per line. " +
  "Never invent or calculate anything. Write numbers as digits.";

// Built directly from the stats, so always accurate
const plainHighlights = ({ scoreboard: s, topScorer: bat, topBowler: bowl }) => [
  `Innings total: ${s.totalRuns}/${s.wickets} in ${s.overs} overs`,
  `Top scorer: ${bat.name}, ${bat.runs} off ${bat.balls} balls`,
  `Best bowler: ${bowl.name}, ${bowl.wickets}/${bowl.runs} in ${bowl.overs} overs`,
];

// Reject replies that quote a number which is not in the stats
function isGrounded(lines, stats) {
  const numbers = (text) => text.match(/\d+(\.\d+)?/g) ?? [];
  const known = new Set(numbers(JSON.stringify(stats)));
  return lines.length === 3 && numbers(lines.join(" ")).every((n) => known.has(n));
}

export async function summarizeInnings(matchId, innings, broadcast) {
  const stats = await extractStats(matchId, innings);
  if (!stats.topScorer) return;

  const reply = await askLLM(JSON.stringify(stats), "", SYSTEM);
  const lines = reply.split("\n").map((l) => l.replace(/^\s*([-*•]|\d\.)\s*/, "").trim()).filter(Boolean);
  const highlights = isGrounded(lines, stats) ? lines : plainHighlights(stats);

  // A late second-innings summary must not leak into the next game
  const filter = innings === 2 ? { matchId, status: "completed" } : { matchId };
  await Match.updateOne(filter, { summaryHighlights: highlights });
  await broadcast(matchId, innings, highlights);
}
