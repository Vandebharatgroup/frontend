import { api } from "../api.js";

export const PurchasesService = {
  getAll: () => api.get("/purchases"),
  create: (data) => api.post("/purchases", data),
  update: (id, data) => api.put(`/purchases/${id}`, data),
  remove: (id) => api.del(`/purchases/${id}`),
};
