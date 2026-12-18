
import { Router } from "express";
import mongoose from "mongoose";

import { env } from "../config/env.js";
import { redisConnection } from "../config/redis.js";

const router = Router();

// Liveness: checks whether the Node.js process is alive.
router.get("/live", (req, res) => {
  res.status(200).json({
    success: true,
    status: "alive",
    timestamp: new Date().toISOString(),
  });
});

// Readiness: checks whether dependencies are available.
router.get("/ready", async (req, res) => {
  const checks = {
    mongodb: "disconnected",
    redis: "disconnected",
  };

  // MongoDB connection state: 1 means connected.
  checks.mongodb =
    mongoose.connection.readyState === 1
      ? "connected"
      : "disconnected";

  // Check Redis with a timeout.
  try {
    await Promise.race([
      redisConnection.ping(),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("Redis health check timed out")),
          1500
        )
      ),
    ]);

    checks.redis = "connected";
  } catch {
    checks.redis = "disconnected";
  }

  const healthy = Object.values(checks).every(
    (status) => status === "connected"
  );

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    status: healthy ? "healthy" : "unhealthy",
    environment: env.NODE_ENV,
    checks,
    timestamp: new Date().toISOString(),
  });
});

// Backward compatibility: existing health URL.
router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HookRelay API is running",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

export default router;
