
import mongoose from "mongoose";
import { z } from "zod";
import Delivery from "../models/Delivery.js";

const historyQuerySchema = z.object({
  endpointId: z.string().refine(
    (value) => mongoose.isValidObjectId(value),
    { message: "Invalid endpoint ID" }
  ),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export async function getDeliveryHistory(query) {
  const parsed = historyQuerySchema.safeParse(query);

  if (!parsed.success) {
    throw Object.assign(
      new Error("Invalid history query"),
      {
        statusCode: 400,
        details: parsed.error.flatten().fieldErrors,
      }
    );
  }

  const { endpointId, cursor, limit } = parsed.data;

  if (cursor && !mongoose.isValidObjectId(cursor)) {
    throw Object.assign(
      new Error("Invalid pagination cursor"),
      { statusCode: 400 }
    );
  }

  const filter = {
    endpoint: endpointId,
    ...(cursor
      ? { _id: { $lt: new mongoose.Types.ObjectId(cursor) } }
      : {}),
  };

  const deliveries = await Delivery.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .select(
      "_id eventType status attempts responseStatus lastError deliveredAt createdAt"
    )
    .lean();

  const hasNextPage = deliveries.length > limit;
  const items = deliveries.slice(0, limit);
  const nextCursor =
    hasNextPage && items.length > 0
      ? items[items.length - 1]._id.toString()
      : null;

  return {
    items: items.map((delivery) => ({
      deliveryId: delivery._id.toString(),
      eventType: delivery.eventType,
      status: delivery.status,
      attempts: delivery.attempts,
      responseStatus: delivery.responseStatus,
      lastError: delivery.lastError,
      deliveredAt: delivery.deliveredAt,
      createdAt: delivery.createdAt,
    })),
    pagination: {
      limit,
      hasNextPage,
      nextCursor,
    },
  };
}
