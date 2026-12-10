import { catalogApi } from "../catalogApi.js";

// One round trip for settings + sections + products instead of three,
// used for the public storefront's first paint.
export const CatalogBootstrapService = {
  get: () => catalogApi.get("/bootstrap"),
};
