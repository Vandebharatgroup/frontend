import { api } from "../api.js";

export const PaymentsService = {
  getAll: () => api.get("/payments"),
  create: (data) => api.post("/payments", data),
};
