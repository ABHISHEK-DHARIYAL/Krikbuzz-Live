// Unit tests for prediction points, locking and duplicates (no database).
// Run by node --test.
import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { Ball } from "../../backend/models/Ball.js";
import { Match } from "../../backend/models/Match.js";
import { Prediction } from "../../backend/models/Prediction.js";
import { placePrediction, scorePrediction } from "../../backend/modules/predictions/prediction.service.js";

const query = (value) => ({ sort: () => query(value), lean: async () => value });
mock.method(Match, "findOne", () => query({ status: "live", oversLimit: 20 }));
mock.method(Ball, "findOne", () => query({ innings: 1, over: 3 }));

const guess = { matchId: "demo", userId: "u1", userName: "Fan", innings: 1, over: 4, bucket: "0-5" };

test("10 exact, 3 adjacent, 0 miss", () => {
  assert.equal(scorePrediction("0-5", 5), 10);
  assert.equal(scorePrediction("6-10", 11), 3);
  assert.equal(scorePrediction("0-5", 6), 3);
  assert.equal(scorePrediction("0-5", 11), 0);
});

test("a started over is locked", async () => {
  await assert.rejects(placePrediction({ ...guess, over: 3 }), { status: 409 });
});

test("a second guess for an over is rejected", async () => {
  mock.method(Prediction, "create", async () => {
    throw Object.assign(new Error("duplicate"), { code: 11000 });
  });
  await assert.rejects(placePrediction(guess), { status: 409, message: /already/ });
});
