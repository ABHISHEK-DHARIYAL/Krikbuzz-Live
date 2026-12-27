// Unit tests for overs, extras and run rate, frontend and backend.
// Run by node --test.
import assert from "node:assert/strict";
import test from "node:test";
import { computeScoreboard } from "../../backend/modules/matches/scoreboard.service.js";
import { scoreOf } from "../../frontend/src/utils/scoreMath.js";

const ball = (seq, extra = {}) => ({ seq, innings: 1, over: 0, runs: 1, extraRuns: 0, extraType: "none", isLegal: true, isWicket: false, batter: "a", bowler: "b", ...extra });
const legal = (n) => Array.from({ length: n }, (_, i) => ball(i + 1));

test("over rolls from 0.5 to 1.0", () => {
  assert.equal(scoreOf(legal(5)).overs, "0.5");
  assert.equal(scoreOf(legal(6)).overs, "1.0");
  assert.equal(computeScoreboard(legal(6)).overs, "1.0");
});

test("wides and no-balls add runs but not balls", () => {
  const extra = { runs: 0, extraRuns: 1, isLegal: false };
  const balls = [...legal(5), ball(6, { ...extra, extraType: "wide" }), ball(7, { ...extra, extraType: "noball", runs: 4 })];
  assert.deepEqual([scoreOf(balls).runs, scoreOf(balls).overs], [11, "0.5"]);
  assert.equal(computeScoreboard(balls).totalRuns, 11);
  assert.equal(computeScoreboard(balls).legalBalls, 5);
});

test("run rate uses legal balls only", () => {
  const balls = legal(9).map((b) => ({ ...b, runs: 2 })); // 18 off 1.3 overs
  assert.equal(computeScoreboard(balls).runRate, 12);
  assert.equal(scoreOf(balls).runRate, "12.00");
  assert.equal(computeScoreboard([]).runRate, 0);
});
