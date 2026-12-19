import { api } from "../api.js";

export const InvestmentsService = {
  getAll: () => api.get("/investments"),
  create: (data) => api.post("/investments", data),
  remove: (id) => api.del(`/investments/${id}`),
};
