
import mongoose from "mongoose";

import { env } from "./config/env.js";
import { closeRedisConnection } from "./config/redis.js";
import app from "./app.js";

async function startServer() {
  await mongoose.connect(env.MONGODB_URI);
  console.log("API: MongoDB connected");

  const server = app.listen(env.PORT, () => {
    console.log(
      `HookRelay running at http://localhost:${env.PORT}`
    );
  });

  let isShuttingDown = false;

  async function shutdown(signal) {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`${signal} received. Closing API...`);

    try {
      // 1. Stop accepting new HTTP requests
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });

      console.log("HTTP server closed");

      // 2. Close MongoDB
      await mongoose.disconnect();
      console.log("MongoDB disconnected");

      // 3. Close Redis
      await closeRedisConnection();

      console.log("API shutdown complete");
    } catch (error) {
      console.error("Server shutdown failed:", error);
      process.exitCode = 1;
    }
  }

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error) => {
  console.error("API startup failed:", error);
  process.exit(1);
});
