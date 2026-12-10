import { describe, it, expect, vi, beforeEach } from "vitest";
import { CatalogSectionsService } from "../../src/services/catalogSections.service.js";

function mockFetchOnce(body = {}) {
  global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) });
}

beforeEach(() => { vi.restoreAllMocks(); });

describe("CatalogSectionsService", () => {
  it("getAll calls GET /api/catalog/sections", async () => {
    mockFetchOnce([{ id: "1", title: "Phones" }]);
    const result = await CatalogSectionsService.getAll();
    expect(fetch).toHaveBeenCalledWith("/api/catalog/sections", expect.objectContaining({ headers: expect.anything() }));
    expect(result).toEqual([{ id: "1", title: "Phones" }]);
  });

  it("create calls POST /api/catalog/sections with a JSON body", async () => {
    mockFetchOnce({ id: "1", title: "Phones" });
    await CatalogSectionsService.create({ title: "Phones" });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/sections");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ title: "Phones" });
  });

  it("update calls PUT /api/catalog/sections/:id", async () => {
    mockFetchOnce({ id: "1", title: "Updated" });
    await CatalogSectionsService.update("1", { title: "Updated" });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/sections/1");
    expect(options.method).toBe("PUT");
  });

  it("remove calls DELETE /api/catalog/sections/:id", async () => {
    mockFetchOnce({ ok: true });
    await CatalogSectionsService.remove("1");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/sections/1");
    expect(options.method).toBe("DELETE");
  });
});
