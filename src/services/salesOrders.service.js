import { api } from "../api.js";

export const SalesOrdersService = {
  getAll: () => api.get("/sales-orders"),
  create: (data) => api.post("/sales-orders", data),
  updateStatus: (id, status) => api.put(`/sales-orders/${id}`, { status }),
  convert: (id) => api.post(`/sales-orders/${id}/convert`),
  remove: (id) => api.del(`/sales-orders/${id}`),
};
