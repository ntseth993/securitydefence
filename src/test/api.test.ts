import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api";

afterEach(() => vi.unstubAllGlobals());

describe("login service errors", () => {
  it.each([502, 503, 504])("reports unavailable service for %s", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Bad gateway", { status })));
    await expect(apiRequest("/auth/signin")).rejects.toThrow(
      "Service unavailable — please try again later."
    );
  });

  it("preserves an actual invalid-credentials response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: "Invalid email or password" }), { status: 401 }
    )));
    await expect(apiRequest("/auth/signin")).rejects.toThrow("Invalid email or password");
  });
});