
import request from "supertest";
import app from "../src/app.js";

describe("HookRelay Health API", () => {
  test("GET /api/v1/health/live should return 200", async () => {
    const response = await request(app)
      .get("/api/v1/health/live");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.status).toBe("alive");
  });

  test("GET /api/v1/health should return API status", async () => {
    const response = await request(app)
      .get("/api/v1/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("HookRelay API is running");
  });
});
