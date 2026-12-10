import { api } from "../api.js";

export const ExpensesService = {
  getAll: () => api.get("/expenses"),
  create: (data) => api.post("/expenses", data),
  remove: (id) => api.del(`/expenses/${id}`),
};
