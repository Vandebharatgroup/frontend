import { api } from "../api.js";

export const SalesService = {
  getAll: () => api.get("/sales"),
  create: (data) => api.post("/sales", data),
  returnSale: (id) => api.post(`/sales/${id}/return`),
  remove: (id) => api.del(`/sales/${id}`),
};
