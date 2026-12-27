// Builds exact, structured stats for an innings from stored balls.
// Used by summary.service.js and ask.service.js as their only facts.
import { getInningsBalls } from "../matches/match.controller.js";
import { computeScoreboard } from "../matches/scoreboard.service.js";

const overBall = (b) => `${b.over}.${b.ballInOver}`;
const rate = (runs, balls) => (balls ? Number(((runs * 100) / balls).toFixed(2)) : 0);

export async function extractStats(matchId, innings) {
  const balls = await getInningsBalls(matchId, innings);
  const { battingStats, bowlingStats, currentOver, currentInnings, ...scoreboard } = computeScoreboard(balls, innings);

  const allBatters = Object.entries(battingStats)
    .map(([name, s]) => ({ name, ...s, strikeRate: rate(s.runs, s.balls) }))
    .sort((a, b) => b.runs - a.runs || a.balls - b.balls);
  // Most wickets first, then fewest runs conceded
  const allBowlers = Object.entries(bowlingStats)
    .map(([name, s]) => ({ name, ...s }))
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs);

  const countOf = (type) => balls.filter((b) => b.extraType === type).length;
  const totalExtras = {
    wides: countOf("wide"),
    noballs: countOf("noball"),
    runs: balls.reduce((sum, b) => sum + b.extraRuns, 0),
  };

  const wicketsList = balls.filter((b) => b.isWicket).map((b) => ({
    batter: b.batter,
    bowler: b.wicketType === "run out" ? null : b.bowler,
    wicketType: b.wicketType,
    over: overBall(b),
  }));
  const recentBalls = balls.slice(-12).map((b) => {
    const { batter, bowler, runs, extraType, extraRuns, isWicket } = b;
    return { over: overBall(b), batter, bowler, runs, extraType, extraRuns, isWicket };
  });

  return {
    matchId, innings, scoreboard,
    topScorer: allBatters[0] ?? null, allBatters,
    topBowler: allBowlers[0] ?? null, allBowlers,
    totalExtras, wicketsList, recentBalls,
  };
}
