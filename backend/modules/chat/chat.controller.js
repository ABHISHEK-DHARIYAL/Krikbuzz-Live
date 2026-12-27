// Returns recent chat messages and posts new, moderated ones.
// Used by chat.routes.js; broadcasts through the WebSocket hub.
import { ChatMessage } from "../../models/ChatMessage.js";
import { Match } from "../../models/Match.js";
import { moderate } from "./moderation.service.js";

export async function listMessages(req, res) {
  const newest = await ChatMessage.find({ matchId: req.params.id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ messages: newest.reverse() }); // oldest first for display
}

export async function postMessage(req, res) {
  const matchId = req.params.id;
  const raw = req.body?.text;
  const text = typeof raw === "string" ? raw.trim() : "";

  if (!text || text.length > 300) {
    return res.status(400).json({ error: "text must be 1-300 characters" });
  }
  if (!(await Match.exists({ matchId }))) {
    return res.status(404).json({ error: "Match not found" });
  }

  const { allowed } = await moderate(text);
  if (!allowed) return res.status(422).json({ error: "Message blocked by moderation" });

  // Author details come from the token, never from the body
  const doc = await ChatMessage.create({ matchId, userId: req.user.id, userName: req.user.name, text });
  const message = doc.toObject();
  await req.app.get("hub")?.broadcastChat(matchId, message);
  res.status(201).json({ message });
}
