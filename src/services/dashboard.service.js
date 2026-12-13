import { api } from "../api.js";

export const DashboardService = {
  get: (from, to) => {
    const qs = new URLSearchParams();
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    const query = qs.toString();
    return api.get(`/dashboard${query ? `?${query}` : ""}`);
  },
};
