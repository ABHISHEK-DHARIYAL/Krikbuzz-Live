// Plays the "demo" match one ball at a time, looping forever.
// Started by the server and controlled through simulate.routes.js.
import { Ball } from "../../models/Ball.js";
import { Match } from "../../models/Match.js";
import { getInningsBalls } from "../matches/match.controller.js";
import { computeScoreboard } from "../matches/scoreboard.service.js";
import { generateBall } from "./ballGenerator.js";

const MATCH_ID = "demo";
const INTERVAL_MS = 2500;

// Other modules plug in here; errors are logged, never thrown
const hooks = { onBall() {}, onOverEnd() {}, onInningsEnd() {} };
export const setSimulatorHooks = (custom) => Object.assign(hooks, custom);
const fire = (name, data) =>
  Promise.resolve().then(() => hooks[name](data)).catch((e) => console.warn(`[sim] ${name}: ${e.message}`));

const isOver = (score, limit, target) =>
  score.wickets >= 10 || score.legalBalls >= limit * 6 || score.totalRuns > target;

async function playBall() {
  const match = await Match.findOne({ matchId: MATCH_ID }).lean();
  if (!match) throw new Error("demo match not seeded");

  // The first innings total is the chase target for the second
  const targetFor = async (innings, balls) =>
    innings === 2 ? computeScoreboard(await getInningsBalls(MATCH_ID, 1, balls[0]?.seq), 1).totalRuns : Infinity;

  let innings = match.currentInnings;
  let balls = await getInningsBalls(MATCH_ID, innings);
  let target = await targetFor(innings, balls);

  // A finished innings stays on screen until the next tick
  if (isOver(computeScoreboard(balls, innings), match.oversLimit, target)) {
    innings = 3 - innings;
    balls = [];
    target = await targetFor(innings, balls);
    if (innings === 1) await Match.updateOne({ matchId: MATCH_ID }, { summaryHighlights: [] });
  }

  const last = await Ball.findOne({ matchId: MATCH_ID }).sort({ seq: -1 }).lean();
  const doc = await Ball.create({ ...generateBall(balls, innings), matchId: MATCH_ID, seq: (last?.seq ?? 0) + 1 });
  const ball = doc.toObject();
  const score = computeScoreboard([...balls, ball], innings);
  const ended = isOver(score, match.oversLimit, target);
  const status = !ended ? "live" : innings === 1 ? "innings_break" : "completed";
  await Match.updateOne({ matchId: MATCH_ID }, { currentInnings: innings, status });

  fire("onBall", { ball, scoreboard: score });

  // Settle the over when it completes, or when the innings cuts it short
  const complete = ball.isLegal && score.legalBalls % 6 === 0;
  if (complete || ended) {
    const overBalls = [...balls, ball].filter((b) => b.over === ball.over);
    const runs = overBalls.reduce((sum, b) => sum + b.runs + b.extraRuns, 0);
    fire("onOverEnd", { matchId: MATCH_ID, innings, over: ball.over, runs, complete });
  }
  if (ended) fire("onInningsEnd", { matchId: MATCH_ID, innings, scoreboard: score });
  return ball;
}

// One ball at a time, so manual and timed balls never clash on seq
let queue = Promise.resolve();
let pending = 0;
let timer = null;

export function emitBall() {
  pending += 1;
  const result = queue.then(playBall).finally(() => (pending -= 1));
  queue = result.catch(() => {});
  return result;
}

export const isRunning = () => timer !== null;

export function startSimulator() {
  timer ??= setInterval(() => {
    if (pending === 0) emitBall().catch((e) => console.error(`[sim] ${e.message}`));
  }, INTERVAL_MS);
}

export function stopSimulator() {
  clearInterval(timer);
  timer = null;
}
