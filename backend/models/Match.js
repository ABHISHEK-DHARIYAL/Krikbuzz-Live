// Defines a match: teams, status, innings, over limit and highlights.
// Used by match setup, live scoring and the scoreboard.
import mongoose from "mongoose";

export const MATCH_STATUSES = ["upcoming", "live", "innings_break", "completed"];

const matchSchema = new mongoose.Schema(
  {
    // Readable public id, e.g. "demo"
    matchId: { type: String, required: true, unique: true, trim: true },
    teamA: { type: String, required: true, trim: true },
    teamB: { type: String, required: true, trim: true },
    status: { type: String, enum: MATCH_STATUSES, default: "upcoming" },
    currentInnings: { type: Number, default: 1, min: 1, max: 2 },
    oversLimit: { type: Number, default: 20, min: 1 },
    summaryHighlights: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const Match = mongoose.model("Match", matchSchema);
