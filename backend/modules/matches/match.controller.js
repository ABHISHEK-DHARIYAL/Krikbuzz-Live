// Serves the match list with scoreboards and the ball-by-ball feed.
// Used by match.routes.js; the simulator reuses getInningsBalls.
import { Ball } from "../../models/Ball.js";
import { Match } from "../../models/Match.js";
import { computeScoreboard } from "./scoreboard.service.js";

// The demo match replays, so take only the latest unbroken run of an innings
export async function getInningsBalls(matchId, innings, beforeSeq = Number.MAX_SAFE_INTEGER) {
  const boundary = await Ball.findOne({ matchId, innings: { $ne: innings }, seq: { $lt: beforeSeq } })
    .sort({ seq: -1 })
    .lean();
  const seq = { $gt: boundary?.seq ?? 0, $lt: beforeSeq };
  return Ball.find({ matchId, innings, seq }).sort({ seq: 1 }).lean();
}

export async function listMatches(req, res) {
  const matches = await Match.find().lean();
  const withScores = await Promise.all(
    matches.map(async (match) => {
      const balls = await getInningsBalls(match.matchId, match.currentInnings);
      return { ...match, scoreboard: computeScoreboard(balls, match.currentInnings) };
    })
  );
  res.json({ matches: withScores });
}

export async function listBalls(req, res) {
  // since = last seq the client already has
  const since = Number(req.query.since ?? 0);
  if (!Number.isInteger(since) || since < 0) {
    return res.status(400).json({ error: "since must be a whole number, 0 or more" });
  }

  const matchId = req.params.id;
  if (!(await Match.exists({ matchId }))) {
    return res.status(404).json({ error: "Match not found" });
  }

  const balls = await Ball.find({ matchId, seq: { $gt: since } }).sort({ seq: 1 }).lean();
  res.json({ balls });
}
