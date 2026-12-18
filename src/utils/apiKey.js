
import { randomBytes, createHash } from "node:crypto";

export function generateApiKey() {
  return `hr_live_${randomBytes(32).toString("hex")}`;
}

export function hashApiKey(apiKey) {
  return createHash("sha256").update(apiKey).digest("hex");
}
