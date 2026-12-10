import { catalogApi } from "../catalogApi.js";

export const CatalogSettingsService = {
  get: () => catalogApi.get("/settings"),
  update: (data, heroImageFile, logoImageFile) => {
    const form = new FormData();
    Object.entries(data).forEach(([k, v]) => form.append(k, v ?? ""));
    if (heroImageFile) form.append("heroImage", heroImageFile);
    if (logoImageFile) form.append("logoImage", logoImageFile);
    return catalogApi.put("/settings", form);
  },
  deleteHeroImage: () => catalogApi.del("/settings/hero-image"),
  deleteLogo: () => catalogApi.del("/settings/logo"),
};
