// Per-socket replay state: DB history first, then live, with no gaps or repeats.
// Used by wsHub.js, one buffer for each connected client.
import { Ball } from "../../models/Ball.js";

const loadFromDb = (matchId, since) =>
  Ball.find({ matchId, seq: { $gt: since } }).sort({ seq: 1 }).lean();

export function createReplayBuffer({ matchId, since, send, loadBalls = loadFromDb }) {
  let lastSentSeq = since;
  let queue = [];
  let live = false;

  // Balls only move forwards; other events pass straight through
  function emit(message) {
    if (message.type === "ball") {
      if (message.seq <= lastSentSeq) return; // duplicate
      lastSentSeq = message.seq;
    }
    send(message);
  }

  async function replay() {
    live = false; // live events queue up while we query
    const balls = await loadBalls(matchId, lastSentSeq);
    for (const ball of balls) emit({ ...ball, type: "ball" });

    // No await below, so nothing can slip in during the switch
    const isBall = (m) => m.type === "ball";
    queue.filter(isBall).sort((a, b) => a.seq - b.seq).forEach(emit);
    queue.filter((m) => !isBall(m)).forEach(emit);
    queue = [];
    live = true;
  }

  async function deliver(message) {
    if (!live) return void queue.push(message);

    // A jump in seq means a live message was lost: refill from the DB
    if (message.type === "ball" && message.seq > lastSentSeq + 1) {
      queue.push(message);
      return replay();
    }
    emit(message);
  }

  return { start: replay, deliver };
}
