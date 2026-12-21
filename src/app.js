
import express from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto";

import { logger } from "./config/logger.js";

import endpointRoutes from "./routes/endpoint.routes.js";
import healthRoutes from "./routes/health.routes.js";
import eventRoutes from "./routes/event.routes.js";
import deliveryRoutes from "./routes/delivery.routes.js";
import { env } from "./config/env.js";
import {
  apiRateLimiter,
  eventRateLimiter,
} from "./middleware/rateLimiter.js";

import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-API-Key"],
    credentials: true,
  })
);

app.use(
  pinoHttp({
    logger,

    genReqId(req, res) {
      const requestId = randomUUID();
      res.setHeader("X-Request-ID", requestId);
      return requestId;
    },

    customLogLevel(req, res, err) {
      if (err || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },

    customProps(req) {
      return {
        requestId: req.id,
      };
    },
  })
);

app.use(express.json({ limit: "1mb" }));

app.use("/api/v1", apiRateLimiter);

app.use("/api/v1/health", healthRoutes);

app.use("/api/v1/events", eventRateLimiter, eventRoutes);

app.use("/api/v1/endpoints", endpointRoutes);

app.use("/api/v1/deliveries", deliveryRoutes);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api-docs.json", (req, res) => {
  res.json(swaggerSpec);
});
app.use(notFound);
app.use(errorHandler);

export default app;
