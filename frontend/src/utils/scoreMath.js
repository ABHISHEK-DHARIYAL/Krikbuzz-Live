// Totals, legal-ball overs and run rate, mirroring the backend.
// Used by Scoreboard.jsx.
export function scoreOf(balls) {
  let runs = 0, wickets = 0, legal = 0;
  for (const b of balls) {
    runs += b.runs + b.extraRuns;
    if (b.isWicket) wickets += 1;
    if (b.isLegal) legal += 1; // wides and no-balls never count
  }
  const overs = `${Math.floor(legal / 6)}.${legal % 6}`;
  const runRate = legal ? ((runs * 6) / legal).toFixed(2) : "0.00";
  return { runs, wickets, overs, runRate };
}

export const badge = (b) =>
  b.isWicket ? "W" : b.extraType === "wide" ? "WD" : b.extraType === "noball" ? "NB" : String(b.runs);
