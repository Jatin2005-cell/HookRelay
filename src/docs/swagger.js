
import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "HookRelay API",
      version: "1.0.0",
      description:
        "Webhook management and event delivery platform.",
    },

    servers: [
  {
    url: "https://hookrelay-api-manx.onrender.com",
    description: "Production server",
  },
  {
    url: "http://localhost:5000",
    description: "Local development",
  },
],

    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "X-API-Key",
        },
      },

      schemas: {
        EndpointInput: {
          type: "object",
          required: ["name", "url"],
          properties: {
            name: {
              type: "string",
              example: "Payment Webhook",
            },
            url: {
              type: "string",
              format: "uri",
              example: "https://example.com/webhook",
            },
          },
        },

        EventInput: {
          type: "object",
          required: ["endpointId", "eventType", "payload"],
          properties: {
            endpointId: {
              type: "string",
              example: "65f123456789abcdef123456",
            },
            eventType: {
              type: "string",
              example: "payment.success",
            },
            payload: {
              type: "object",
              additionalProperties: true,
              example: {
                orderId: "ORD-101",
                amount: 499,
              },
            },
          },
        },

        SuccessResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: true,
            },
            message: {
              type: "string",
            },
            data: {
              type: "object",
              additionalProperties: true,
            },
          },
        },
      },
    },

    paths: {
      "/api/v1/endpoints": {
        get: {
          tags: ["Endpoints"],
          summary: "List webhook endpoints",
          security: [{ ApiKeyAuth: [] }],
          parameters: [
            {
              name: "limit",
              in: "query",
              schema: {
                type: "integer",
                default: 10,
                minimum: 1,
                maximum: 50,
              },
            },
            {
              name: "cursor",
              in: "query",
              schema: { type: "string" },
              description: "Pagination cursor from previous response",
            },
          ],
          responses: {
            200: {
              description: "Endpoints retrieved successfully",
            },
            401: { description: "Unauthorized" },
          },
        },

        post: {
          tags: ["Endpoints"],
          summary: "Register a webhook endpoint",
          security: [{ ApiKeyAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/EndpointInput",
                },
              },
            },
          },
          responses: {
            201: { description: "Endpoint created" },
            400: { description: "Invalid input" },
          },
        },
      },

      "/api/v1/endpoints/{id}": {
        get: {
          tags: ["Endpoints"],
          summary: "Get endpoint by ID",
          security: [{ ApiKeyAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: {
            200: { description: "Endpoint retrieved" },
            404: { description: "Endpoint not found" },
          },
        },

        patch: {
          tags: ["Endpoints"],
          summary: "Update endpoint",
          security: [{ ApiKeyAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/EndpointInput",
                },
              },
            },
          },
          responses: {
            200: { description: "Endpoint updated" },
            400: { description: "Invalid input" },
          },
        },

        delete: {
          tags: ["Endpoints"],
          summary: "Delete endpoint",
          security: [{ ApiKeyAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: {
            200: { description: "Endpoint deleted" },
            404: { description: "Endpoint not found" },
          },
        },
      },

      "/api/v1/events": {
        post: {
          tags: ["Events"],
          summary: "Publish an event",
          security: [{ ApiKeyAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/EventInput",
                },
              },
            },
          },
          responses: {
            202: { description: "Event accepted for delivery" },
            400: { description: "Invalid event" },
          },
        },
      },

      "/api/v1/deliveries": {
        get: {
          tags: ["Deliveries"],
          summary: "Get delivery history",
          security: [{ ApiKeyAuth: [] }],
          parameters: [
            {
              name: "endpointId",
              in: "query",
              required: true,
              schema: { type: "string" },
            },
            {
              name: "cursor",
              in: "query",
              schema: { type: "string" },
            },
            {
              name: "limit",
              in: "query",
              schema: {
                type: "integer",
                default: 10,
                minimum: 1,
                maximum: 50,
              },
            },
          ],
          responses: {
            200: { description: "Delivery history retrieved" },
            400: { description: "Invalid query" },
          },
        },
      },

      "/api/v1/health": {
        get: {
          tags: ["Health"],
          summary: "Basic API health",
          responses: {
            200: { description: "API is running" },
          },
        },
      },

      "/api/v1/health/live": {
        get: {
          tags: ["Health"],
          summary: "Liveness check",
          responses: {
            200: { description: "Process is alive" },
          },
        },
      },

      "/api/v1/health/ready": {
        get: {
          tags: ["Health"],
          summary: "Readiness check",
          responses: {
            200: { description: "Dependencies healthy" },
            503: { description: "Dependency unavailable" },
          },
        },
      },
    },
  },

  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
