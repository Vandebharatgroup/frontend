import { api } from "../api.js";

export const CashTransfersService = {
  getAll: () => api.get("/cash-transfers"),
  create: (data) => api.post("/cash-transfers", data),
  remove: (id) => api.del(`/cash-transfers/${id}`),
};
