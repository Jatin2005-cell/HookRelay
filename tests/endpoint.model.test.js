
import Endpoint from "../src/models/Endpoint.js";

describe("Endpoint Model", () => {
  test("should create an endpoint successfully", async () => {
    const endpoint = await Endpoint.create({
      name: "Test Endpoint",
      url: "https://example.com/webhook",
    });

    expect(endpoint._id).toBeDefined();
    expect(endpoint.name).toBe("Test Endpoint");
    expect(endpoint.url).toBe(
      "https://example.com/webhook"
    );
    expect(endpoint.enabled).toBe(true);
  });

  test("should reject endpoint without a name", async () => {
    await expect(
      Endpoint.create({
        url: "https://example.com/webhook",
      })
    ).rejects.toThrow();
  });
});
