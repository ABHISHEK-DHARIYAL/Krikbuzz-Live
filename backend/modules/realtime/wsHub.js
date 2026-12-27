// WebSocket server on /ws that groups clients by match and broadcasts events.
// Attached to the HTTP server at startup; other modules call broadcast*().
import { WebSocketServer } from "ws";
import { createPubSub } from "./pubsub.js";
import { createReplayBuffer } from "./replayBuffer.js";

const HEARTBEAT_MS = 15_000;
const MAX_BACKLOG = 8 * 1024 * 1024; // bytes waiting on a slow client

export function attachWsHub(server, pubsub = createPubSub()) {
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 1024 });
  const clients = new Map(); // matchId -> Set<WebSocket>
  const buffers = new WeakMap(); // socket -> replay buffer
  const encoded = new WeakMap(); // message -> JSON, built once for all clients

  function send(socket, message) {
    if (socket.readyState !== socket.OPEN) return;
    if (socket.bufferedAmount > MAX_BACKLOG) return socket.terminate();
    if (!encoded.has(message)) encoded.set(message, JSON.stringify(message));
    socket.send(encoded.get(message));
  }

  // A failed replay closes the socket so the client reconnects
  const guard = (socket, task) =>
    task.catch((e) => {
      console.warn(`[ws] replay failed: ${e.message}`);
      socket.close(1011, "replay failed");
    });

  pubsub.subscribe(({ matchId, message }) => {
    for (const socket of clients.get(matchId) ?? []) {
      guard(socket, buffers.get(socket).deliver(message));
    }
  });

  wss.on("connection", (socket, req) => {
    const params = new URL(req.url, "http://localhost").searchParams;
    const matchId = params.get("matchId");
    const since = Number(params.get("since") ?? 0);
    socket.on("error", () => socket.terminate());
    if (!matchId || !Number.isSafeInteger(since) || since < 0) {
      return socket.close(1008, "bad matchId or since");
    }

    const buffer = createReplayBuffer({ matchId, since, send: (m) => send(socket, m) });
    buffers.set(socket, buffer);
    // Register BEFORE replaying, so no live ball falls in between
    if (!clients.has(matchId)) clients.set(matchId, new Set());
    clients.get(matchId).add(socket);

    socket.isAlive = true;
    socket.on("pong", () => (socket.isAlive = true));
    socket.on("close", () => {
      const group = clients.get(matchId);
      group?.delete(socket);
      if (group?.size === 0) clients.delete(matchId);
    });
    guard(socket, buffer.start());
  });

  // Drop sockets that did not answer the previous ping
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.isAlive) socket.terminate();
      else {
        socket.isAlive = false;
        socket.ping();
      }
    }
  }, HEARTBEAT_MS);
  wss.on("close", () => clearInterval(heartbeat));

  const publish = (matchId, message) => pubsub.publish({ matchId, message });

  return {
    wss,
    broadcastBall: (ball) => publish(ball.matchId, { ...ball, type: "ball" }),
    broadcastCommentary: ({ matchId, seq, commentary }) => publish(matchId, { type: "commentary", seq, commentary }),
    broadcastChat: (matchId, message) => publish(matchId, { type: "chat", message }),
    broadcastLeaderboard: (matchId, leaderboard) => publish(matchId, { type: "leaderboard", leaderboard }),
    broadcastInningsSummary: (matchId, innings, highlights) => publish(matchId, { type: "innings_summary", innings, highlights }),
  };
}
