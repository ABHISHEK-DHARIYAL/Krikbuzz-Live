// Writes one commentary line for a ball, saves it and broadcasts it.
// Called by server.js after each ball, without being awaited.
import { askLLM } from "../../config/llm.js";
import { Ball } from "../../models/Ball.js";

const SYSTEM =
  "Write ONE short, punchy cricket commentary line (max 20 words) using ONLY the ball JSON. " +
  "Do not invent scores, shot types, fielders or history. Plain text only.";

function facts(b) {
  const { batter, bowler, runs, extraType, extraRuns, isWicket, wicketType } = b;
  return { over: `${b.over}.${b.ballInOver}`, batter, bowler, runs, extraType, extraRuns, isWicket, wicketType };
}

// Used when the LLM is off or slow
function plainLine(b) {
  const event = b.isWicket ? `OUT, ${b.wicketType}!` : b.extraType !== "none" ? b.extraType : `${b.runs} run(s)`;
  return `${b.bowler} to ${b.batter}: ${event}`;
}

export async function generateCommentary(ball, broadcast) {
  try {
    const reply = await askLLM(JSON.stringify(facts(ball)), plainLine(ball), SYSTEM);
    const commentary = reply.split("\n")[0].slice(0, 200);
    await Ball.updateOne({ _id: ball._id }, { commentary });
    await broadcast({ matchId: ball.matchId, seq: ball.seq, commentary });
  } catch (error) {
    console.warn(`[commentary] ${error.message}`); // never affects the match
  }
}
