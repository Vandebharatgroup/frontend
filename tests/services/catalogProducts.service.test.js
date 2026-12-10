import { describe, it, expect, vi, beforeEach } from "vitest";
import { CatalogProductsService } from "../../src/services/catalogProducts.service.js";

function mockFetchOnce(body = {}) {
  global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) });
}

beforeEach(() => { vi.restoreAllMocks(); });

describe("CatalogProductsService", () => {
  it("getAll calls GET /api/catalog/products", async () => {
    mockFetchOnce([{ id: "1", name: "Phone" }]);
    const result = await CatalogProductsService.getAll();
    expect(fetch).toHaveBeenCalledWith("/api/catalog/products", expect.objectContaining({ headers: expect.anything() }));
    expect(result).toEqual([{ id: "1", name: "Phone" }]);
  });

  it("create sends a FormData body built from the given fields", async () => {
    mockFetchOnce({ id: "1", name: "Phone" });
    await CatalogProductsService.create({ name: "Phone", price: 499 });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/products");
    expect(options.method).toBe("POST");
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get("name")).toBe("Phone");
    expect(options.body.get("price")).toBe("499");
    expect(options.body.has("image")).toBe(false);
  });

  it("create attaches the image file under the 'image' field when given one", async () => {
    mockFetchOnce({ id: "1", name: "Phone" });
    const file = new File(["fake-bytes"], "photo.png", { type: "image/png" });
    await CatalogProductsService.create({ name: "Phone" }, file);
    const [, options] = fetch.mock.calls[0];
    expect(options.body.get("image")).toBe(file);
  });

  it("update calls PUT /api/catalog/products/:id with a FormData body", async () => {
    mockFetchOnce({ id: "1", name: "Updated" });
    await CatalogProductsService.update("1", { name: "Updated" });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/products/1");
    expect(options.method).toBe("PUT");
    expect(options.body).toBeInstanceOf(FormData);
  });

  it("remove calls DELETE /api/catalog/products/:id", async () => {
    mockFetchOnce({ ok: true });
    await CatalogProductsService.remove("1");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/products/1");
    expect(options.method).toBe("DELETE");
  });
});
