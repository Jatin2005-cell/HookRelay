
import IORedis from "ioredis";
import { env } from "./env.js";

export const redisConnection = new IORedis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,

  // Required by BullMQ.
  maxRetriesPerRequest: null,

  // Retry connection if Redis becomes unavailable.
  retryStrategy(times) {
    return Math.min(times * 500, 5000);
  },
});

redisConnection.on("connect", () => {
  console.log("Redis: connecting...");
});

redisConnection.on("ready", () => {
  console.log("Redis: connection ready");
});

redisConnection.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

redisConnection.on("reconnecting", () => {
  console.log("Redis: reconnecting...");
});

redisConnection.on("close", () => {
  console.log("Redis: connection closed");
});

// Gracefully close Redis connection
export async function closeRedisConnection() {
  if (redisConnection.status !== "end") {
    await redisConnection.quit();
    console.log("Redis: shutdown complete");
  }
}
