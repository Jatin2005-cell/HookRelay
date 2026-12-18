
import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";

import { rateLimitRedis } from "../config/rateLimitRedis.js";

// Shared Redis command handler
const sendCommand = (...args) => rateLimitRedis.call(...args);

// Global API rate limiter
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  store: new RedisStore({
    sendCommand,
    prefix: "hookrelay:rate-limit:global:",
  }),

  // Continue serving requests if Redis is unavailable.
  passOnStoreError: true,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Strict event publishing rate limiter
export const eventRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  store: new RedisStore({
    sendCommand,
    prefix: "hookrelay:rate-limit:events:",
  }),

  passOnStoreError: true,

  message: {
    success: false,
    message: "Event publishing limit exceeded. Try again later.",
  },
});
