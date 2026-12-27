// Places, locks and scores over predictions, and builds the leaderboard.
// Used by the prediction controller and the simulator's over-end hook.
import { Ball } from "../../models/Ball.js";
import { Match } from "../../models/Match.js";
import { BUCKETS, Prediction } from "../../models/Prediction.js";
import { getInningsBalls } from "../matches/match.controller.js";

const httpError = (status, message) => Object.assign(new Error(message), { status });
const bucketOf = (runs) => (runs <= 5 ? "0-5" : runs <= 10 ? "6-10" : "11+");

// 10 for the exact bucket, 3 for the one next to it
export function scorePrediction(predictedBucket, actualRuns) {
  const picked = BUCKETS.indexOf(predictedBucket);
  if (picked === -1) return 0;
  const distance = Math.abs(picked - BUCKETS.indexOf(bucketOf(actualRuns)));
  return distance === 0 ? 10 : distance === 1 ? 3 : 0;
}

// Throws once the over can no longer be predicted
async function assertOpen(matchId, innings, over) {
  const match = await Match.findOne({ matchId }).lean();
  if (!match) throw httpError(404, "Match not found");
  if (over >= match.oversLimit) throw httpError(400, "Over is beyond the limit");

  const last = await Ball.findOne({ matchId }).sort({ seq: -1 }).lean();
  const inningsEnded = match.status === "innings_break" && innings === last?.innings;
  const started =
    last && (innings < last.innings || (innings === last.innings && over <= last.over));
  if (match.status === "completed" || inningsEnded || started) {
    throw httpError(409, "Predictions are locked for this over");
  }
}

export async function placePrediction({ matchId, userId, userName, innings, over, bucket }) {
  await assertOpen(matchId, innings, over);

  let prediction;
  try {
    // The unique index rejects a second guess, even from parallel requests
    prediction = await Prediction.create({ matchId, userId, userName, innings, over, bucket });
  } catch (error) {
    if (error.code === 11000) throw httpError(409, "You already predicted this over");
    throw error;
  }

  // A ball may have landed while we were saving: check again and undo
  try {
    await assertOpen(matchId, innings, over);
  } catch (error) {
    await Prediction.deleteOne({ _id: prediction._id });
    throw error;
  }
  return prediction;
}

export async function scoreCompletedOver(matchId, innings, over) {
  const balls = (await getInningsBalls(matchId, innings)).filter((b) => b.over === over);

  if (balls.length > 0) {
    const runs = balls.reduce((sum, b) => sum + b.runs + b.extraRuns, 0);
    const open = await Prediction.find({ matchId, innings, over, scored: false }).lean();
    const updates = open.map((p) => ({
      updateOne: {
        filter: { _id: p._id, scored: false }, // never award twice
        update: { points: scorePrediction(p.bucket, runs), scored: true },
      },
    }));
    if (updates.length) await Prediction.bulkWrite(updates);
  }
  return getLeaderboard(matchId);
}

export function getLeaderboard(matchId) {
  return Prediction.aggregate([
    { $match: { matchId, scored: true } },
    { $group: { _id: "$userId", userName: { $last: "$userName" }, points: { $sum: "$points" } } },
    { $sort: { points: -1, userName: 1 } },
    { $project: { _id: 0, userId: "$_id", userName: 1, points: 1 } },
  ]);
}
