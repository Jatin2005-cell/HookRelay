
import { redisConnection } from "./redis.js";

export const rateLimitRedis = redisConnection.duplicate({
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});

rateLimitRedis.on("error", (error) => {
  console.error("Rate-limit Redis error:", error.message);
});

rateLimitRedis.on("ready", () => {
  console.log("Rate-limit Redis: ready");
});
