import { api } from "../api.js";

export const EstimatesService = {
  getAll: () => api.get("/estimates"),
  create: (data) => api.post("/estimates", data),
  updateStatus: (id, status) => api.put(`/estimates/${id}`, { status }),
  convert: (id) => api.post(`/estimates/${id}/convert`),
  remove: (id) => api.del(`/estimates/${id}`),
};
