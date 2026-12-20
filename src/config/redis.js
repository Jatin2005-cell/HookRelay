
import IORedis from "ioredis";
import { env } from "./env.js";

const redisOptions = {
  // Required by BullMQ.
  maxRetriesPerRequest: null,

  // Retry connection if Redis becomes unavailable.
  retryStrategy(times) {
    return Math.min(times * 500, 5000);
  },
};

// Production: connect using Upstash Redis URL.
// Local development: connect using host and port.
export const redisConnection = env.REDIS_URL
  ? new IORedis(env.REDIS_URL, redisOptions)
  : new IORedis({
      ...redisOptions,
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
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

export async function closeRedisConnection() {
  if (redisConnection.status !== "end") {
    await redisConnection.quit();
    console.log("Redis: shutdown complete");
  }
}
