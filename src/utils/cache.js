
import { redisConnection } from "../config/redis.js";

// Separate connection so cache failures don't block BullMQ operations.
const cacheRedis = redisConnection.duplicate({
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});

cacheRedis.on("error", (error) => {
  console.error("Cache Redis error:", error.message);
});

export async function getCache(key) {
  try {
    const cachedData = await cacheRedis.get(key);

    if (cachedData === null) {
      return null;
    }

    try {
      return JSON.parse(cachedData);
    } catch {
      // Remove corrupted cache data.
      await cacheRedis.del(key);
      return null;
    }
  } catch (error) {
    console.error("Cache read failed:", error.message);
    return null;
  }
}

export async function setCache(key, value, ttl = 60) {
  try {
    await cacheRedis.set(
      key,
      JSON.stringify(value),
      "EX",
      ttl
    );

    return true;
  } catch (error) {
    console.error("Cache write failed:", error.message);
    return false;
  }
}

export async function deleteCache(key) {
  try {
    await cacheRedis.del(key);
    return true;
  } catch (error) {
    console.error("Cache invalidation failed:", error.message);
    return false;
  }
}
