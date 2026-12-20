
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(5000),

  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  MONGODB_URI: z
    .string()
    .trim()
    .min(1)
    .refine(
      (value) =>
        value.startsWith("mongodb://") ||
        value.startsWith("mongodb+srv://"),
      { message: "Invalid MongoDB connection URI" }
    ),

  REDIS_URL: z
    .string()
    .trim()
    .url()
    .refine(
      (value) =>
        value.startsWith("redis://") ||
        value.startsWith("rediss://"),
      { message: "Invalid Redis connection URL" }
    )
    .optional(),

  REDIS_HOST: z.string().trim().min(1).default("127.0.0.1"),

  REDIS_PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(6379),

  HOOKRELAY_API_KEY: z.string().trim().min(32),

  CLIENT_URL: z
    .string()
    .url()
    .refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      { message: "CLIENT_URL must use HTTP or HTTPS" }
    )
    .default("http://localhost:5173"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment configuration:");
  console.error(result.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = result.data;
