// Connects to MongoDB through Mongoose and logs connection changes.
// Used once by the backend server at startup.
import mongoose from "mongoose";
import { env } from "./env.js";

// Log later drops and recoveries
mongoose.connection.on("disconnected", () => console.warn("[db] disconnected"));
mongoose.connection.on("reconnected", () => console.log("[db] reconnected"));

export async function connectDB(uri = env.mongoUri) {
  try {
    // Fail fast if the server is unreachable
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

    // Log host and name only, never the URI (it may hold a password)
    const { host, name } = mongoose.connection;
    console.log(`[db] connected to ${name} at ${host}`);
    return mongoose.connection;
  } catch (error) {
    console.error(`[db] connection failed: ${error.message}`);
    throw error; // the server decides whether to exit
  }
}
