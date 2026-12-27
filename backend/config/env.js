// Loads environment variables and exports them with safe defaults.
// Imported by every backend module that needs configuration.
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// Resolve .env from the project root, whatever the current directory is
dotenv.config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
  quiet: true,
});

// Treat blank values as missing
const read = (key, fallback = "") => process.env[key]?.trim() || fallback;

const isProduction = read("NODE_ENV") === "production";

// Never sign production tokens with the public dev secret
if (isProduction && ["", "change-me"].includes(read("JWT_SECRET"))) {
  throw new Error("JWT_SECRET must be set in production");
}

export const env = Object.freeze({
  isProduction,
  port: Number(read("PORT", "4000")) || 4000,
  mongoUri: read("MONGO_URI", "mongodb://127.0.0.1:27017/krikbuzz-live"),
  jwtSecret: read("JWT_SECRET", "dev-only-secret"),
  llmProvider: read("LLM_PROVIDER", "gemini").toLowerCase(),
  llmApiKey: read("LLM_API_KEY"), // empty = LLM disabled
  llmModel: read("LLM_MODEL"), // empty = provider default
  adminEmail: read("ADMIN_EMAIL", "admin@example.com").toLowerCase(),
  adminPassword: read("ADMIN_PASSWORD"), // empty = do not create an admin
  redisUrl: read("REDIS_URL"), // optional
});
