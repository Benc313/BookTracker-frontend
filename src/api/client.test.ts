import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiClient, getRetainedRequestCount } from "./client";

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API client auth middleware", () => {
  it("retries a 401 once with a freshly fetched token", async () => {
    const fetchMock = vi.fn();
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ detail: "expired" }, 401))
      .mockResolvedValueOnce(jsonResponse({ id: "user-1" }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const getToken = vi
      .fn()
      .mockResolvedValueOnce("stale-token")
      .mockResolvedValueOnce("fresh-token");

    const client = createApiClient(getToken);
    const result = await client.GET("/api/v1/users/me");

    expect(result.response.status).toBe(200);
    expect(result.data).toEqual({ id: "user-1" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getToken).toHaveBeenNthCalledWith(1);
    expect(getToken).toHaveBeenNthCalledWith(2, { skipCache: true });

    const firstRequest = fetchMock.mock.calls[0]?.[0] as Request;
    const retryRequest = fetchMock.mock.calls[1]?.[0] as Request;
    expect(firstRequest.headers.get("Authorization")).toBe("Bearer stale-token");
    expect(retryRequest.headers.get("Authorization")).toBe("Bearer fresh-token");

    // The retry completed, so nothing may stay behind in the middleware maps.
    expect(getRetainedRequestCount(client)).toBe(0);
  });

  it("retains no per-request state after a network error", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);

    const getToken = vi.fn().mockResolvedValue("token");
    const client = createApiClient(getToken);

    await expect(client.GET("/api/v1/users/me")).rejects.toThrow(
      "Failed to fetch",
    );

    expect(getRetainedRequestCount(client)).toBe(0);
  });

  it("retains no per-request state when the 401 retry fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ detail: "expired" }, 401))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);

    const client = createApiClient(vi.fn().mockResolvedValue("token"));

    await expect(client.GET("/api/v1/users/me")).rejects.toThrow(
      "Failed to fetch",
    );

    expect(getRetainedRequestCount(client)).toBe(0);
  });

  it("retains nothing after a non-401 response", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ detail: "nope" }, 500));
    vi.stubGlobal("fetch", fetchMock);

    const client = createApiClient(vi.fn().mockResolvedValue("token"));
    await client.GET("/api/v1/users/me");

    expect(getRetainedRequestCount(client)).toBe(0);
  });

  it("does not retry more than once", async () => {
    const fetchMock = vi.fn();
    fetchMock.mockImplementation(async () =>
      jsonResponse({ detail: "still expired" }, 401),
    );
    vi.stubGlobal("fetch", fetchMock);

    const getToken = vi.fn().mockResolvedValue("token");
    const client = createApiClient(getToken);

    const result = await client.GET("/api/v1/users/me");

    expect(result.response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getToken).toHaveBeenCalledTimes(2);
  });
});
