// 50-client WebSocket fan-out and reconnect replay test.
// Needs a running server with the simulator on.
import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import WebSocket from "ws";

const BASE = process.env.BASE_URL ?? "http://localhost:4000";
const up = await fetch(`${BASE}/api/health`).then((r) => r.ok, () => false);
const skip = !up && !process.env.BASE_URL && "no local server";

// A client records each ball and when it arrived
function connect(since) {
  const client = { balls: [], socket: new WebSocket(`${BASE.replace(/^http/, "ws")}/ws?matchId=demo&since=${since}`) };
  client.socket.on("message", (raw) => {
    const m = JSON.parse(raw);
    if (m.type === "ball") client.balls.push({ seq: m.seq, at: Date.now() });
  });
  client.open = new Promise((ok, fail) => client.socket.once("open", ok).once("error", fail));
  client.lastSeq = () => client.balls.at(-1)?.seq ?? since;
  return client;
}

async function until(check, ms = 15_000) {
  const end = Date.now() + ms;
  while (!check()) {
    assert.ok(Date.now() < end, "timed out: is the simulator running?");
    await sleep(25);
  }
}

test("50 clients: fan-out and replay", { skip, timeout: 60_000 }, async () => {
  const history = await (await fetch(`${BASE}/api/matches/demo/balls?since=0`)).json();
  const clients = Array.from({ length: 50 }, () => connect(history.balls.at(-1)?.seq ?? 0));
  let back = [];
  try {
    await Promise.all(clients.map((c) => c.open));
    await sleep(200);
    const target = Math.max(...clients.map((c) => c.lastSeq())) + 1;
    await until(() => clients.every((c) => c.lastSeq() >= target));
    const times = clients.map((c) => c.balls.find((b) => b.seq === target).at);
    assert.ok(Math.max(...times) - Math.min(...times) < 1000, "fan-out spread over 1s");

    const dropped = clients.slice(0, 5);
    dropped.forEach((c) => c.socket.terminate());
    const since = dropped.map((c) => c.lastSeq());
    await until(() => clients[10].lastSeq() >= Math.max(...since) + 2);

    const missedTo = clients[10].lastSeq();
    back = since.map(connect);
    await until(() => back.every((c) => c.lastSeq() > missedTo));
    back.forEach((c, i) => {
      // Exactly since+1, since+2, ... : no gap, repeat or reorder
      c.balls.forEach((b, n) => assert.equal(b.seq, since[i] + n + 1));
    });
  } finally {
    [...clients, ...back].forEach((c) => c.socket.terminate());
  }
});
