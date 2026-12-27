// Defines a fan's guess of the run bucket for one over.
// Used by the prediction game and its leaderboard.
import mongoose from "mongoose";

export const BUCKETS = ["0-5", "6-10", "11+"];

const predictionSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true }, // copied to avoid joins
    innings: { type: Number, required: true, min: 1, max: 2 },
    over: { type: Number, required: true, min: 0 }, // same numbering as Ball
    bucket: { type: String, enum: BUCKETS, required: true },
    points: { type: Number, default: 0 },
    scored: { type: Boolean, default: false }, // true once points are awarded
  },
  { timestamps: true }
);

// One prediction per user per over
predictionSchema.index(
  { matchId: 1, userId: 1, innings: 1, over: 1 },
  { unique: true }
);

export const Prediction = mongoose.model("Prediction", predictionSchema);
