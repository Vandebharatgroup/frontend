import { catalogApi } from "../catalogApi.js";

function toForm(data, imageFile) {
  const form = new FormData();
  Object.entries(data).forEach(([k, v]) => form.append(k, v ?? ""));
  if (imageFile) form.append("image", imageFile);
  return form;
}

export const CatalogProductsService = {
  getAll: () => catalogApi.get("/products"),
  create: (data, imageFile) => catalogApi.post("/products", toForm(data, imageFile)),
  update: (id, data, imageFile) => catalogApi.put(`/products/${id}`, toForm(data, imageFile)),
  remove: (id) => catalogApi.del(`/products/${id}`),
};
