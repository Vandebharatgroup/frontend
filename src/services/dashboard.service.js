import { api } from "../api.js";

export const DashboardService = {
  get: () => api.get("/dashboard"),
};
