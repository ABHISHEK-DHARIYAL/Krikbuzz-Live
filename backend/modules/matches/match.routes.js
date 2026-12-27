// Maps the public match endpoints to their handlers.
// Mounted by the Express app under /api/matches.
import { Router } from "express";
import { listBalls, listMatches } from "./match.controller.js";

export const matchRouter = Router();

matchRouter.get("/", listMatches);
matchRouter.get("/:id/balls", listBalls);
