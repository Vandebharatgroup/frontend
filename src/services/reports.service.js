import { api } from "../api.js";

export const ReportsService = {
  getSales: (qs) => api.get(`/reports/sales?${qs}`),
  getPurchases: (qs) => api.get(`/reports/purchases?${qs}`),
  getStock: () => api.get("/reports/stock"),
  getPnl: (qs) => api.get(`/reports/pnl?${qs}`),
  getGst: (qs) => api.get(`/reports/gst?${qs}`),
  getComparison: () => api.get("/reports/comparison"),
};
