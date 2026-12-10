import { api } from "../api.js";

export const CategoriesService = {
  getAll: () => api.get("/categories"),
  create: (data) => api.post("/categories", data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.del(`/categories/${id}`),
};
