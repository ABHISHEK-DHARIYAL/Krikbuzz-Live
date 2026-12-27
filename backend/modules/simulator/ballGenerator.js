// Generates the next random delivery from the innings played so far.
// Used by matchSimulator.js; holds no state, so restarts are safe.

const INDIA = ["Rohit Sharma", "Shubman Gill", "Virat Kohli", "Suryakumar Yadav", "Rishabh Pant", "Hardik Pandya", "Ravindra Jadeja", "Axar Patel", "Kuldeep Yadav", "Jasprit Bumrah", "Arshdeep Singh"];
const WORLD = ["Travis Head", "Jos Buttler", "Kane Williamson", "Babar Azam", "Heinrich Klaasen", "Glenn Maxwell", "Sam Curran", "Rashid Khan", "Pat Cummins", "Trent Boult", "Kagiso Rabada"];

// [outcome, weight out of 100]
const ODDS = [[0, 32], [1, 34], [2, 9], [3, 1], [4, 11], [6, 5], ["wicket", 4], ["wide", 3], ["noball", 1]];
const DISMISSALS = ["bowled", "caught", "lbw", "run out", "stumped"];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function pickOutcome() {
  let roll = Math.random() * 100;
  return ODDS.find(([, weight]) => (roll -= weight) < 0)[0];
}

// Replay the innings to work out who is on strike and how far it has gone
function replay(balls) {
  let striker = 0, partner = 1, next = 2, legal = 0;
  for (const b of balls) {
    if (b.isWicket) striker = next++;
    else if (b.runs % 2 === 1) [striker, partner] = [partner, striker];
    if (b.isLegal && ++legal % 6 === 0) [striker, partner] = [partner, striker];
  }
  return { striker, legal };
}

export function generateBall(balls, innings) {
  const [batting, fielding] = innings === 1 ? [INDIA, WORLD] : [WORLD, INDIA];
  const { striker, legal } = replay(balls);
  const over = Math.floor(legal / 6);
  const outcome = pickOutcome();
  const extraType = outcome === "wide" || outcome === "noball" ? outcome : "none";
  const isWicket = outcome === "wicket";

  return {
    innings,
    over,
    ballInOver: (legal % 6) + 1, // an extra is re-bowled under the same number
    runs: typeof outcome === "number" ? outcome : outcome === "noball" ? pick([0, 1, 4]) : 0,
    extraType,
    extraRuns: extraType === "none" ? 0 : 1,
    isLegal: extraType === "none",
    isWicket,
    wicketType: isWicket ? pick(DISMISSALS) : null,
    batter: batting[striker],
    bowler: fielding[6 + (over % 5)], // last five players rotate overs
  };
}
