
import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";

export const deliveryQueue = new Queue("webhook-deliveries", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

