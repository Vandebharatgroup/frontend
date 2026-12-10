import { describe, it, expect, vi, beforeEach } from "vitest";
import { CatalogSettingsService } from "../../src/services/catalogSettings.service.js";

function mockFetchOnce(body = {}) {
  global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) });
}

beforeEach(() => { vi.restoreAllMocks(); });

describe("CatalogSettingsService", () => {
  it("get calls GET /api/catalog/settings", async () => {
    mockFetchOnce({ id: 1, shopName: "Vande Bharat Group" });
    const result = await CatalogSettingsService.get();
    expect(fetch).toHaveBeenCalledWith("/api/catalog/settings", expect.objectContaining({ headers: expect.anything() }));
    expect(result.shopName).toBe("Vande Bharat Group");
  });

  it("update sends a FormData body with every field, without hero/logo files", async () => {
    mockFetchOnce({ id: 1, shopName: "Updated" });
    await CatalogSettingsService.update({ shopName: "Updated", tagline: "Tag" });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/settings");
    expect(options.method).toBe("PUT");
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get("shopName")).toBe("Updated");
    expect(options.body.has("heroImage")).toBe(false);
    expect(options.body.has("logoImage")).toBe(false);
  });

  it("update attaches heroImage and logoImage files when given both", async () => {
    mockFetchOnce({ id: 1 });
    const heroFile = new File(["hero-bytes"], "hero.png", { type: "image/png" });
    const logoFile = new File(["logo-bytes"], "logo.png", { type: "image/png" });
    await CatalogSettingsService.update({ shopName: "X" }, heroFile, logoFile);
    const [, options] = fetch.mock.calls[0];
    expect(options.body.get("heroImage")).toBe(heroFile);
    expect(options.body.get("logoImage")).toBe(logoFile);
  });

  it("deleteHeroImage calls DELETE /api/catalog/settings/hero-image", async () => {
    mockFetchOnce({ id: 1, heroImagePath: null });
    await CatalogSettingsService.deleteHeroImage();
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/settings/hero-image");
    expect(options.method).toBe("DELETE");
  });

  it("deleteLogo calls DELETE /api/catalog/settings/logo", async () => {
    mockFetchOnce({ id: 1, logoPath: null });
    await CatalogSettingsService.deleteLogo();
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/catalog/settings/logo");
    expect(options.method).toBe("DELETE");
  });
});
