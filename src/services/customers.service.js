import { api } from "../api.js";

export const CustomersService = {
  getAll: () => api.get("/customers"),
  create: (data) => api.post("/customers", data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  remove: (id) => api.del(`/customers/${id}`),
};
