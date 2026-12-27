// Fans events out in memory, or through Redis when REDIS_URL is set.
// Used by wsHub.js so every server instance receives every broadcast.
import { env } from "../../config/env.js";

const CHANNEL = "krikbuzz:events";

export function createPubSub(redisUrl = env.redisUrl) {
  const handlers = new Set();
  const fanOut = (event) => handlers.forEach((handle) => handle(event));
  let publisher = null;
  let subscriber = null;

  async function connectRedis() {
    const { createClient } = await import("redis"); // loaded only if needed
    // Fail publishes at once while offline, instead of queueing them
    publisher = createClient({ url: redisUrl, disableOfflineQueue: true });
    subscriber = publisher.duplicate();

    for (const client of [publisher, subscriber]) {
      client.on("error", (e) => console.warn(`[pubsub] redis: ${e.message}`));
    }
    await Promise.all([publisher.connect(), subscriber.connect()]);
    await subscriber.subscribe(CHANNEL, (raw) => fanOut(JSON.parse(raw)));
    console.log("[pubsub] using redis");
  }

  // Connects in the background so a dead Redis never blocks startup
  const ready = redisUrl
    ? connectRedis().catch((e) => console.warn(`[pubsub] local only: ${e.message}`))
    : Promise.resolve();

  async function publish(event) {
    if (publisher?.isReady && subscriber?.isReady) {
      try {
        return void (await publisher.publish(CHANNEL, JSON.stringify(event)));
      } catch (e) {
        console.warn(`[pubsub] publish failed: ${e.message}`);
      }
    }
    fanOut(event); // no Redis: this instance's clients still get it
  }

  function subscribe(handler) {
    handlers.add(handler);
    return () => handlers.delete(handler);
  }

  // Drops both connections on shutdown
  const close = () => [publisher, subscriber].forEach((c) => c?.isOpen && c.destroy());

  return { publish, subscribe, ready, close };
}
