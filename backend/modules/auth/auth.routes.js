// Maps POST /signup and POST /login to their handlers.
// Mounted by the Express app, e.g. under /api/auth.
import express, { Router } from "express";
import { login, signup } from "./auth.controller.js";

export const authRouter = Router();

// Auth payloads are tiny, so cap the body size
authRouter.use(express.json({ limit: "10kb" }));

authRouter.post("/signup", signup);
authRouter.post("/login", login);
