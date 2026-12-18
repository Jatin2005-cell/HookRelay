
import { publishEvent } from "../services/event.service.js";

export async function createEvent(req, res, next) {
  try {
    const result = await publishEvent(req.body);

    return res.status(202).json({
      success: true,
      message: "Event accepted for delivery",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
