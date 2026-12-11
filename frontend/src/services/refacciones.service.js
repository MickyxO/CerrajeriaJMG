import { apiRequest } from "./api";

export const refaccionesService = {
  /** Backend: GET /buscarrefacciones?q&idServicio&limit (búsqueda tolerante, ordenada por relevancia) */
  buscar(q, { idServicio, limit, signal } = {}) {
    return apiRequest("/buscarrefacciones", { params: { q, idServicio, limit }, signal });
  },

  /** Backend: GET /refaccionesfrecuentes/:idServicio?limit (vinculada primero, luego co-ocurrencia en ventas) */
  frecuentes(idServicio, { limit, signal } = {}) {
    return apiRequest(`/refaccionesfrecuentes/${encodeURIComponent(idServicio)}`, { params: { limit }, signal });
  },
};
