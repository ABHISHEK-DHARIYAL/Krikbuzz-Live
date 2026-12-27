// Builds the Express app: API routes, error handling and the built frontend.
// Used by server.js, and by tests that need the app without a server.
import express from "express";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { askRouter } from "./modules/ai/ask.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { chatRouter } from "./modules/chat/chat.routes.js";
import { matchRouter } from "./modules/matches/match.routes.js";
import { predictionRouter } from "./modules/predictions/prediction.routes.js";
import { simulateRouter } from "./modules/simulator/simulate.routes.js";

const DIST = fileURLToPath(new URL("../frontend/dist", import.meta.url));

export function createApp() {
  const app = express();
  // Behind one hosting proxy, req.ip must be the visitor's address
  if (env.isProduction) app.set("trust proxy", 1);

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", authRouter);
  app.use("/api/matches", matchRouter, simulateRouter, predictionRouter, chatRouter, askRouter);
  // Unknown API paths get JSON, not the frontend page
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

  if (env.isProduction) {
    app.use(express.static(DIST));
    // SPA fallback: the client router handles every other page URL
    app.use((req, res, next) => {
      if (req.method !== "GET") return next();
      res.sendFile("index.html", { root: DIST }, (err) => err && next(err));
    });
  }

  app.use(errorHandler); // must stay last
  return app;
}
