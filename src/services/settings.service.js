import { api } from "../api.js";

export const SettingsService = {
  get: () => api.get("/settings"),
  update: (data) => api.put("/settings", data),
};
