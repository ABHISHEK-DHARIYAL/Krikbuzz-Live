// Starts the backend: database, seed data, HTTP, WebSocket and simulator.
// Entry point for "npm start" and "npm run dev".
import http from "node:http";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { generateCommentary } from "./modules/ai/commentary.service.js";
import { summarizeInnings } from "./modules/ai/summary.service.js";
import { scoreCompletedOver } from "./modules/predictions/prediction.service.js";
import { attachWsHub } from "./modules/realtime/wsHub.js";
import { setSimulatorHooks, startSimulator } from "./modules/simulator/matchSimulator.js";
import { seedDemo } from "./seed/seedDemo.js";

async function start() {
  await connectDB();
  await seedDemo(); // before listening, so the admin email cannot be claimed

  const app = createApp();
  const server = http.createServer(app);
  const hub = attachWsHub(server);
  app.set("hub", hub); // lets request handlers broadcast

  setSimulatorHooks({
    onBall: ({ ball }) => {
      hub.broadcastBall(ball);
      generateCommentary(ball, hub.broadcastCommentary); // not awaited
    },
    onOverEnd: async ({ matchId, innings, over }) =>
      hub.broadcastLeaderboard(matchId, await scoreCompletedOver(matchId, innings, over)),
    onInningsEnd: ({ matchId, innings }) =>
      summarizeInnings(matchId, innings, hub.broadcastInningsSummary),
  });

  // The ws server re-emits HTTP server errors, such as a busy port
  hub.wss.on("error", (error) => {
    console.error(`[server] ${error.message}`);
    process.exit(1);
  });
  server.listen(env.port, () => {
    console.log(`[server] listening on port ${env.port}`);
    startSimulator();
  });
}

start().catch((error) => {
  console.error(`[server] failed to start: ${error.message}`);
  process.exit(1);
});
