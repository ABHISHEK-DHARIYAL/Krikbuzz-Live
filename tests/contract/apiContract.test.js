// HTTP contract tests against a running server (BASE_URL or localhost:4000).
// Run by node --test; skipped if no local server is up.
import assert from "node:assert/strict";
import test from "node:test";

const BASE = process.env.BASE_URL ?? "http://localhost:4000";
const up = await fetch(`${BASE}/api/health`).then((r) => r.ok, () => false);
const skip = !up && !process.env.BASE_URL && "no local server";

async function call(path, body, token) {
  const res = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

async function newFan() {
  const email = `t${Date.now()}${Math.random().toString(36).slice(2)}@test.dev`;
  const password = "password123";
  const signup = await call("/api/auth/signup", { email, password, name: "Tester", role: "admin" });
  assert.equal(signup.status, 201);
  assert.equal(signup.data.user.role, "fan");
  assert.equal((await call("/api/auth/login", { email, password })).status, 200);
  return signup.data.token;
}

test("health, matches and ball feed", { skip }, async () => {
  assert.deepEqual((await call("/api/health")).data, { status: "ok" });
  assert.ok((await call("/api/matches")).data.matches.some((m) => m.matchId === "demo"));
  const { balls } = (await call("/api/matches/demo/balls?since=0")).data;
  assert.ok(balls.every((b, i) => i === 0 || b.seq > balls[i - 1].seq));
});

test("simulate needs an admin", { skip }, async () => {
  assert.equal((await call("/api/matches/demo/simulate", {})).status, 401);
  assert.equal((await call("/api/matches/demo/simulate", {}, await newFan())).status, 403);
});

test("prediction lock and duplicate", { skip }, async (t) => {
  const token = await newFan();
  const post = (innings, over) => call("/api/matches/demo/predictions", { innings, over, bucket: "0-5" }, token);
  const last = (await call("/api/matches/demo/balls?since=0")).data.balls.at(-1);
  if (!last) return t.skip("no balls bowled yet");
  assert.equal((await post(last.innings, last.over)).status, 409);

  const first = await post(2, 19);
  if (first.status === 409) return t.skip("no open over right now");
  assert.equal(first.status, 201);
  assert.equal((await post(2, 19)).status, 409);
});

test("chat moderation and rate limit", { skip }, async () => {
  const chat = (text, token) => call("/api/matches/demo/chat", { text }, token);
  assert.equal((await chat("you bastard", await newFan())).status, 422);
  const token = await newFan();
  // Sent together so slow moderation cannot stretch the 10s window
  const results = await Promise.all(Array.from({ length: 6 }, (_, i) => chat(`good shot ${i}`, token)));
  assert.equal(results.filter((r) => r.status === 429).length, 1);
});

test("ask refuses what the stats cannot answer", { skip }, async (t) => {
  const { data, status } = await call("/api/matches/demo/ask", { question: "What did the captain eat for breakfast?" });
  assert.equal(status, 200);
  if (/unavailable/i.test(data.answer)) return t.skip("LLM not configured or too slow");
  assert.match(data.answer, /does not contain|doesn't contain/i);
});
