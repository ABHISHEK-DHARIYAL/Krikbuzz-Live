// In-memory sliding window limiter: 5 messages per 10 seconds per user.
// Used by chat, as HTTP middleware or through check() for WebSockets.

export function createRateLimiter({ max = 5, windowMs = 10_000 } = {}) {
  const hits = new Map(); // userId -> timestamps of accepted messages

  // Keep only the timestamps still inside the window
  const recent = (key, now) =>
    (hits.get(key) ?? []).filter((time) => now - time < windowMs);

  function check(userId, now = Date.now()) {
    const times = recent(userId, now);
    const allowed = times.length < max;
    if (allowed) times.push(now); // rejected attempts do not count
    hits.set(userId, times);

    // Seconds until the oldest hit leaves the window
    const retryAfter = allowed ? 0 : Math.ceil((times[0] + windowMs - now) / 1000);
    return { allowed, retryAfter };
  }

  // Drop idle users so the map cannot grow forever
  setInterval(() => {
    const now = Date.now();
    for (const key of hits.keys()) {
      if (recent(key, now).length === 0) hits.delete(key);
    }
  }, windowMs).unref(); // do not keep the process alive

  // Must run after auth.js, which sets req.user
  function middleware(req, res, next) {
    const { allowed, retryAfter } = check(req.user.id);
    if (allowed) return next();

    res.set("Retry-After", String(retryAfter));
    res.status(429).json({ error: "Too many messages", retryAfter });
  }

  return { check, middleware };
}

export const chatRateLimiter = createRateLimiter();
