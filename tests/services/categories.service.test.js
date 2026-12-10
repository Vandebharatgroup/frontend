import { describe, it, expect, vi, beforeEach } from "vitest";
import { CategoriesService } from "../../src/services/categories.service.js";

function mockFetchOnce(body = {}) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(body),
  });
}

beforeEach(() => { vi.restoreAllMocks(); });

describe("CategoriesService", () => {
  it("getAll calls GET /api/categories", async () => {
    mockFetchOnce([{ id: "1", name: "Phones" }]);
    const result = await CategoriesService.getAll();
    expect(fetch).toHaveBeenCalledWith("/api/categories", expect.objectContaining({ headers: expect.anything() }));
    expect(result).toEqual([{ id: "1", name: "Phones" }]);
  });

  it("create calls POST /api/categories with JSON body", async () => {
    mockFetchOnce({ id: "1", name: "Phones" });
    await CategoriesService.create({ name: "Phones" });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/categories");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ name: "Phones" });
  });

  it("update calls PUT /api/categories/:id", async () => {
    mockFetchOnce({ id: "1", name: "Updated" });
    await CategoriesService.update("1", { name: "Updated" });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/categories/1");
    expect(options.method).toBe("PUT");
  });

  it("remove calls DELETE /api/categories/:id", async () => {
    mockFetchOnce({ ok: true });
    await CategoriesService.remove("1");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/categories/1");
    expect(options.method).toBe("DELETE");
  });

  it("throws with the server error message on a non-ok response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Something went wrong" }),
    });
    await expect(CategoriesService.getAll()).rejects.toThrow("Something went wrong");
  });
});
