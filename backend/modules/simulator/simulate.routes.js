// Admin-only endpoint to bowl one ball or start/stop the simulator.
// Mounted by the Express app under /api/matches.
import express, { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { requireAdmin } from "../../middleware/requireAdmin.js";
import { emitBall, isRunning, startSimulator, stopSimulator } from "./matchSimulator.js";

export const simulateRouter = Router();

async function simulate(req, res) {
  if (req.params.id !== "demo") {
    return res.status(404).json({ error: "Only the demo match can be simulated" });
  }

  const action = req.body?.action ?? "ball"; // default: bowl one ball
  if (action === "ball") {
    return res.json({ ball: await emitBall(), running: isRunning() });
  }
  if (action === "start") startSimulator();
  else if (action === "stop") stopSimulator();
  else return res.status(400).json({ error: "action must be ball, start or stop" });

  res.json({ running: isRunning() });
}

// auth gives 401, requireAdmin gives 403, both before the body is read
simulateRouter.post("/:id/simulate", auth, requireAdmin, express.json({ limit: "1kb" }), simulate);
