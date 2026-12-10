import { catalogApi } from "../catalogApi.js";

export const CatalogSectionsService = {
  getAll: () => catalogApi.get("/sections"),
  create: (data) => catalogApi.post("/sections", data),
  update: (id, data) => catalogApi.put(`/sections/${id}`, data),
  remove: (id) => catalogApi.del(`/sections/${id}`),
};
