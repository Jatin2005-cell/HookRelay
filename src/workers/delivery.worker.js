
import mongoose from "mongoose";
import { Worker, UnrecoverableError } from "bullmq";

import { env } from "../config/env.js";
import { redisConnection } from "../config/redis.js";
import Delivery from "../models/Delivery.js";
import Endpoint from "../models/Endpoint.js";

function isRetryableStatus(status) {
  return status === 408 ||
    status === 425 ||
    status === 429 ||
    status >= 500;
}

async function processDelivery(job) {
  const { deliveryId } = job.data;

  console.log(`Processing delivery: ${deliveryId}`);

  const currentAttempt = job.attemptsMade + 1;
  const maxAttempts = job.opts.attempts ?? 1;

  const delivery = await Delivery.findById(deliveryId);

  if (!delivery) {
    throw new UnrecoverableError(
      `Delivery not found: ${deliveryId}`
    );
  }

  try {
    const endpoint = await Endpoint.findById(delivery.endpoint);

    if (!endpoint || !endpoint.enabled) {
      throw new UnrecoverableError(
        "Endpoint not found or disabled"
      );
    }

    delivery.status = "processing";
    delivery.attempts = currentAttempt;
    await delivery.save();

    const response = await fetch(endpoint.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hookrelay-event": delivery.eventType,
        "x-hookrelay-delivery": delivery._id.toString(),
      },
      body: JSON.stringify(delivery.payload),
      signal: AbortSignal.timeout(5000),
      redirect: "manual",
    });

    delivery.responseStatus = response.status;

    if (!response.ok) {
      const message = `Destination returned HTTP ${response.status}`;

      delivery.lastError = message;

      if (!isRetryableStatus(response.status)) {
        delivery.status = "failed";
        await delivery.save();

        throw new UnrecoverableError(message);
      }

      throw new Error(message);
    }

    delivery.status = "success";
    delivery.deliveredAt = new Date();
    delivery.lastError = null;

    await delivery.save();

    console.log(`Delivery successful: ${deliveryId}`);

    return {
      deliveryId,
      status: "success",
      responseStatus: response.status,
    };

  } catch (error) {
    delivery.lastError = error.message;

    const permanent = error instanceof UnrecoverableError;
    const finalAttempt = currentAttempt >= maxAttempts;

    delivery.status =
      permanent || finalAttempt ? "failed" : "pending";

    await delivery.save();

    console.error(
      `Delivery attempt ${currentAttempt} failed:`,
      error.message
    );

    throw error;
  }
}

async function startWorker() {
  await mongoose.connect(env.MONGODB_URI);
  console.log("Worker: MongoDB connected");

  const worker = new Worker(
    "webhook-deliveries",
    processDelivery,
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );

  worker.on("completed", (job, result) => {
    console.log(`Job ${job.id} completed`, result);
  });

  worker.on("failed", (job, error) => {
    console.error(
      `Job ${job?.id} failed:`,
      error.message
    );
  });

  worker.on("error", (error) => {
    console.error("Worker error:", error.message);
  });

  console.log("HookRelay delivery worker started");

  const shutdown = async (signal) => {
    console.log(`${signal} received. Closing worker...`);

    await worker.close();
    await mongoose.disconnect();
    await redisConnection.quit();

    process.exit(0);
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

startWorker().catch((error) => {
  console.error("Could not start worker:", error);
  process.exit(1);
});
