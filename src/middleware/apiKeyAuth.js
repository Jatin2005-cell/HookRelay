
import { timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

export function apiKeyAuth(req, res, next) {
  const providedKey = req.get("x-api-key");

  if (!providedKey || providedKey.length > 200) {
    return res.status(401).json({
      success: false,
      message: "Missing or invalid API key",
    });
  }

  const expected = Buffer.from(env.HOOKRELAY_API_KEY);
  const provided = Buffer.from(providedKey);

  if (
    expected.length !== provided.length ||
    !timingSafeEqual(expected, provided)
  ) {
    return res.status(401).json({
      success: false,
      message: "Missing or invalid API key",
    });
  }

  next();
}
