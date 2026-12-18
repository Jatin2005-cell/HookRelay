
import mongoose from "mongoose";
import { z } from "zod";

import Endpoint from "../models/Endpoint.js";
import Delivery from "../models/Delivery.js";
import { deliveryQueue } from "../queues/delivery.queue.js";

const eventSchema = z
  .object({
    endpointId: z.string().refine(
      (value) => mongoose.isValidObjectId(value),
      { message: "Invalid endpoint ID" }
    ),
    eventType: z.string().trim().min(1).max(100),
    payload: z.record(z.string(), z.unknown()),
  })
  .strict();

function createError(message, statusCode, details) {
  return Object.assign(new Error(message), {
    statusCode,
    details,
  });
}

export async function publishEvent(input) {
  // 1. Validate incoming event
  const parsed = eventSchema.safeParse(input);

  if (!parsed.success) {
    throw createError(
      "Invalid event input",
      400,
      parsed.error.flatten().fieldErrors
    );
  }

  const { endpointId, eventType, payload } = parsed.data;

  // 2. Find destination endpoint
  const endpoint = await Endpoint.findById(endpointId);

  if (!endpoint) {
    throw createError("Endpoint not found", 404);
  }

  if (!endpoint.enabled) {
    throw createError("Endpoint is disabled", 409);
  }

  // 3. Create delivery record in MongoDB
  const delivery = await Delivery.create({
    endpoint: endpoint._id,
    eventType,
    payload,
    status: "pending",
  });

  // 4. Add background job to BullMQ
  try {
    await deliveryQueue.add(
      "deliver-webhook",
      {
        deliveryId: delivery._id.toString(),
      },
      {
        jobId: delivery._id.toString(),
      }
    );
  } catch (error) {
    // Redis enqueue failed: preserve the record and expose its failure
    delivery.status = "failed";
    delivery.lastError = "Failed to enqueue delivery job";
    await delivery.save();

    throw createError(
      "Could not schedule webhook delivery",
      503
    );
  }

  // 5. Return immediately; worker handles actual HTTP request
  return {
    deliveryId: delivery._id.toString(),
    endpointId: endpoint._id.toString(),
    eventType,
    status: "pending",
  };
}
