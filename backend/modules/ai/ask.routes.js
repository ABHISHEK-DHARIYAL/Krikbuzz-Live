// Public endpoint for asking questions about the match.
// Mounted by app.js under /api/matches.
import express, { Router } from "express";
import { createRateLimiter } from "../../middleware/rateLimit.js";
import { answerQuestion } from "./ask.service.js";

export const askRouter = Router();
const limiter = createRateLimiter(); // 5 per 10s per IP, to protect LLM quota

async function ask(req, res) {
  const { allowed, retryAfter } = limiter.check(req.ip);
  if (!allowed) return res.status(429).json({ error: "Too many questions", retryAfter });

  const raw = req.body?.question;
  const question = typeof raw === "string" ? raw.trim() : "";
  if (!question || question.length > 300) {
    return res.status(400).json({ error: "question must be 1-300 characters" });
  }
  res.json({ answer: await answerQuestion(req.params.id, question) });
}

askRouter.post("/:id/ask", express.json({ limit: "2kb" }), ask);
