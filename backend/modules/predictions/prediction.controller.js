// Validates prediction input and returns predictions and leaderboards.
// Used by prediction.routes.js as the request handlers.
import { BUCKETS } from "../../models/Prediction.js";
import { getLeaderboard, placePrediction } from "./prediction.service.js";

export async function createPrediction(req, res) {
  const { innings, over, bucket } = req.body ?? {};
  const badRequest = (error) => res.status(400).json({ error });

  // Real integers only: "1" and 1.5 are rejected
  if (innings !== 1 && innings !== 2) return badRequest("innings must be 1 or 2");
  if (!Number.isInteger(over) || over < 0) {
    return badRequest("over must be a whole number, 0 = first over");
  }
  if (!BUCKETS.includes(bucket)) {
    return badRequest(`bucket must be one of ${BUCKETS.join(", ")}`);
  }

  // Identity comes from the token, never from the body
  const prediction = await placePrediction({
    matchId: req.params.id,
    userId: req.user.id,
    userName: req.user.name,
    innings,
    over,
    bucket,
  });
  res.status(201).json({ prediction });
}

export async function showLeaderboard(req, res) {
  res.json({ leaderboard: await getLeaderboard(req.params.id) });
}
