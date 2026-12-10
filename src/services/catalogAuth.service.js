import { catalogApi, setCatalogToken } from "../catalogApi.js";

export const CatalogAuthService = {
  login: async (email, password) => {
    const res = await catalogApi.post("/auth/login", { email, password });
    setCatalogToken(res.token);
    return res;
  },
  logout: () => setCatalogToken(null),
  me: () => catalogApi.get("/auth/me"),
};
