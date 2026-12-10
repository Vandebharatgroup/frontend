import { getCatalogToken, setCatalogToken } from "./catalogApi.js";

const BASE = "/api";

async function request(path, options = {}) {
  const token = getCatalogToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const res = await fetch(BASE + path, { ...options, headers });
  if (res.status === 401) {
    // Session expired or was never valid - same login covers the ERP and the
    // catalog admin, so clearing it here and sending the user back to sign in
    // is correct for either area.
    setCatalogToken(null);
    window.location.href = "/admin/mandeep";
    throw new Error("Not authenticated");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
  put: (path, body) => request(path, { method: "PUT", body: JSON.stringify(body) }),
  del: (path) => request(path, { method: "DELETE" })
};

export const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
export const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-";
