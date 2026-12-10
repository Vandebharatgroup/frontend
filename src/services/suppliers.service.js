import { api } from "../api.js";

export const SuppliersService = {
  getAll: () => api.get("/suppliers"),
  create: (data) => api.post("/suppliers", data),
  update: (id, data) => api.put(`/suppliers/${id}`, data),
  remove: (id) => api.del(`/suppliers/${id}`),
};
