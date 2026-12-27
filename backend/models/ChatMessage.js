// Defines one chat message posted in a match room.
// Used by the live chat to save and reload history.
import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true }, // copied to avoid joins
    // Cap length to limit spam
    text: { type: String, required: true, trim: true, maxlength: 300 },
  },
  // Messages are never edited
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Fast "latest messages for this match" queries
chatMessageSchema.index({ matchId: 1, createdAt: -1 });

export const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);
