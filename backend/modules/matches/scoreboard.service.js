// Pure function that turns one innings' balls into a live scoreboard.
// Used by the match controller and the match simulator.

const toOvers = (legal) => `${Math.floor(legal / 6)}.${legal % 6}`;
const perOver = (runs, legal) => (legal ? Number(((runs * 6) / legal).toFixed(2)) : 0);
const label = (b) =>
  b.isWicket ? "W" : b.extraType === "wide" ? "Wd" : b.extraType === "noball" ? `Nb+${b.runs}` : String(b.runs);

export function computeScoreboard(balls, currentInnings = 1) {
  const innings = balls
    .filter((b) => b.innings === currentInnings)
    .sort((a, b) => a.seq - b.seq);
  // Player names are keys, so use objects without a prototype
  const battingStats = Object.create(null);
  const bowlingStats = Object.create(null);
  let totalRuns = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const b of innings) {
    const runs = b.runs + b.extraRuns; // extras always count as runs
    totalRuns += runs;
    if (b.isLegal) legalBalls += 1; // wides and no-balls never do
    if (b.isWicket) wickets += 1;

    const bat = (battingStats[b.batter] ??= { runs: 0, balls: 0, fours: 0, sixes: 0, isOut: false });
    bat.runs += b.runs;
    if (b.extraType !== "wide") bat.balls += 1; // a no-ball is faced, a wide is not
    if (b.runs === 4) bat.fours += 1;
    if (b.runs === 6) bat.sixes += 1;
    if (b.isWicket) bat.isOut = true;

    const bowl = (bowlingStats[b.bowler] ??= { runs: 0, legalBalls: 0, overs: "0.0", wickets: 0, economy: 0 });
    bowl.runs += runs;
    if (b.isLegal) bowl.legalBalls += 1;
    if (b.isWicket && b.wicketType !== "run out") bowl.wickets += 1;
    bowl.overs = toOvers(bowl.legalBalls);
    bowl.economy = perOver(bowl.runs, bowl.legalBalls);
  }

  // The over of the latest delivery, including its extras
  const over = innings.at(-1)?.over ?? 0;
  const currentOver = { number: over, balls: innings.filter((b) => b.over === over).map(label) };

  return {
    totalRuns, wickets, legalBalls, overs: toOvers(legalBalls),
    runRate: perOver(totalRuns, legalBalls),
    battingStats, bowlingStats, currentOver, currentInnings,
  };
}
