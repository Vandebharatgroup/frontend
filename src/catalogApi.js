const BASE = "/api/catalog";
const TOKEN_KEY = "catalogToken";

export const getCatalogToken = () => localStorage.getItem(TOKEN_KEY);
export const setCatalogToken = (t) => t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);

async function request(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const headers = { ...(isForm ? {} : { "Content-Type": "application/json" }), ...options.headers };
  const token = getCatalogToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, { ...options, headers });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (HTTP ${res.status})`);
  return data ?? {};
}

export const catalogApi = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body) }),
  // A FormData PUT (i.e. an edit that includes an image file) is sent as a
  // POST with a method-override header instead of a real PUT. PHP only
  // natively parses multipart bodies into $_FILES for POST - PUT falls back
  // to this app's own hand-rolled multipart parser, which has proven far
  // less reliable for real photos than PHP's native parsing. Overriding
  // keeps the server-side behavior (routes to the PUT handler) while
  // getting the robust native upload parsing.
  put: (path, body) => {
    const isForm = body instanceof FormData;
    return request(path, {
      method: isForm ? "POST" : "PUT",
      body: isForm ? body : JSON.stringify(body),
      headers: isForm ? { "X-HTTP-Method-Override": "PUT" } : {},
    });
  },
  del: (path) => request(path, { method: "DELETE" }),
};
