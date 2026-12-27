// Defines one delivery: runs, extras, wicket, players and commentary.
// Used by live scoring, the ball feed and prediction scoring.
import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    seq: { type: Number, required: true, min: 1 }, // delivery order in the match
    innings: { type: Number, required: true, min: 1, max: 2 },
    over: { type: Number, required: true, min: 0 }, // 0 = first over
    ballInOver: { type: Number, required: true, min: 1 },
    runs: { type: Number, default: 0, min: 0 }, // excludes extraRuns
    extraType: { type: String, enum: ["none", "wide", "noball"], default: "none" },
    extraRuns: { type: Number, default: 0, min: 0 },
    isLegal: { type: Boolean, default: true },
    isWicket: { type: Boolean, default: false },
    wicketType: { type: String, default: null },
    batter: { type: String, required: true, trim: true },
    bowler: { type: String, required: true, trim: true },
    commentary: { type: String, default: "" },
  },
  // Deliveries only record when they were created
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Wides and no-balls never count towards the over
ballSchema.pre("validate", function () {
  this.isLegal = this.extraType === "none";
});

// seq is unique within a match, which also blocks double submits
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export const Ball = mongoose.model("Ball", ballSchema);
