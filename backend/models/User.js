// Defines a user account with a hashed password and a role.
// Used by authentication and admin permission checks.
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true, // one account per email
      lowercase: true,
      trim: true,
    },
    // Store only the hash; hidden from queries unless selected
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    role: { type: String, enum: ["fan", "admin"], default: "fan" },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
