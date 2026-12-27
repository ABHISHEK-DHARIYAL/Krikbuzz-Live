// Maps the prediction and leaderboard endpoints to their handlers.
// Mounted by the Express app under /api/matches.
import express, { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { createPrediction, showLeaderboard } from "./prediction.controller.js";

export const predictionRouter = Router();

// Only signed-in users may predict; anyone may read the leaderboard
predictionRouter.post("/:id/predictions", auth, express.json({ limit: "1kb" }), createPrediction);
predictionRouter.get("/:id/leaderboard", showLeaderboard);
