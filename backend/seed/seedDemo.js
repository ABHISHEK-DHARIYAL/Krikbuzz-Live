// Ensures the "demo" match and one admin account exist.
// Called by the server at startup, after the database connects.
import { env } from "../config/env.js";
import { Match } from "../models/Match.js";
import { User } from "../models/User.js";
import { hashPassword } from "../modules/auth/auth.service.js";

async function seedMatch() {
  // $setOnInsert leaves an existing match (and its score) untouched
  await Match.updateOne(
    { matchId: "demo" },
    { $setOnInsert: { teamA: "Team A", teamB: "Team B" } },
    { upsert: true }
  );
}

async function seedAdmin() {
  const { adminEmail: email, adminPassword: password } = env;
  if (password.length < 8) {
    console.warn("[seed] admin skipped: set ADMIN_PASSWORD (8+ characters)");
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    // Never auto-promote: someone else may have signed up with this email
    if (existing.role !== "admin") {
      console.warn(`[seed] ${email} exists but is not an admin`);
    }
    return;
  }

  const passwordHash = await hashPassword(password);
  await User.create({ email, name: "Admin", passwordHash, role: "admin" });
  console.log(`[seed] admin created: ${email}`);
}

export async function seedDemo() {
  await seedMatch();
  await seedAdmin();
}
