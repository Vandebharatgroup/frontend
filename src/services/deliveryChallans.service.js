import { api } from "../api.js";

export const DeliveryChallansService = {
  getAll: () => api.get("/delivery-challans"),
  create: (data) => api.post("/delivery-challans", data),
  remove: (id) => api.del(`/delivery-challans/${id}`),
};
