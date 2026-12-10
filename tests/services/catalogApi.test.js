import { describe, it, expect, vi, beforeEach } from "vitest";
import { catalogApi, getCatalogToken, setCatalogToken } from "../../src/catalogApi.js";

function mockFetchOnce(ok, body = {}) {
  global.fetch = vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(body) });
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("catalogApi", () => {
  it("stores and clears the catalog token in localStorage", () => {
    expect(getCatalogToken()).toBeNull();
    setCatalogToken("abc123");
    expect(getCatalogToken()).toBe("abc123");
    setCatalogToken(null);
    expect(getCatalogToken()).toBeNull();
  });

  it("sends requests without an Authorization header when logged out", async () => {
    mockFetchOnce(true, []);
    await catalogApi.get("/sections");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/sections");
    expect(options.headers.Authorization).toBeUndefined();
  });

  it("attaches a Bearer token once logged in", async () => {
    setCatalogToken("my-token");
    mockFetchOnce(true, []);
    await catalogApi.get("/sections");
    const [, options] = fetch.mock.calls[0];
    expect(options.headers.Authorization).toBe("Bearer my-token");
  });

  it("JSON-encodes plain object bodies with a Content-Type header", async () => {
    mockFetchOnce(true, { ok: true });
    await catalogApi.post("/sections", { title: "Phones" });
    const [, options] = fetch.mock.calls[0];
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(options.body)).toEqual({ title: "Phones" });
  });

  it("passes FormData bodies through untouched, without a Content-Type header", async () => {
    mockFetchOnce(true, { ok: true });
    const form = new FormData();
    form.append("name", "Test Product");
    await catalogApi.post("/products", form);
    const [, options] = fetch.mock.calls[0];
    expect(options.body).toBe(form);
    expect(options.headers["Content-Type"]).toBeUndefined();
  });

  it("throws the server's error message on a non-ok response", async () => {
    mockFetchOnce(false, { error: "Invalid email or password" });
    await expect(catalogApi.get("/auth/me")).rejects.toThrow("Invalid email or password");
  });

  it("falls back to a generic error message when the response has no error field", async () => {
    mockFetchOnce(false, {});
    await expect(catalogApi.get("/auth/me")).rejects.toThrow("Request failed");
  });
});
