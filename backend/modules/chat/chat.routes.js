// Maps the chat endpoints to their handlers.
// Mounted by app.js under /api/matches.
import express, { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { chatRateLimiter } from "../../middleware/rateLimit.js";
import { listMessages, postMessage } from "./chat.controller.js";

export const chatRouter = Router();

chatRouter.get("/:id/chat", listMessages);
// Order matters: identify the user, limit them, then read the body
chatRouter.post("/:id/chat", auth, chatRateLimiter.middleware, express.json({ limit: "2kb" }), postMessage);
