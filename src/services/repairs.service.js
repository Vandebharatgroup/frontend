import { api } from "../api.js";

export const RepairsService = {
  getAll: () => api.get("/repairs"),
  create: (data) => api.post("/repairs", data),
  updateStatus: (id, status) => api.put(`/repairs/${id}`, { status }),
  update: (id, data) => api.put(`/repairs/${id}/details`, data),
  remove: (id) => api.del(`/repairs/${id}`),
  addPart: (id, data) => api.post(`/repairs/${id}/parts`, data),
};
