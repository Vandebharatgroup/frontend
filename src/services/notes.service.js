import { api } from "../api.js";

export const NotesService = {
  getAll: () => api.get("/notes"),
  create: (data) => api.post("/notes", data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  remove: (id) => api.del(`/notes/${id}`),
};
