import { apiRequest } from "./api";

export const refaccionesService = {
  /** Backend: GET /buscarrefacciones?q&idServicio&marca&modelo&anio&limit (búsqueda tolerante, ordenada por relevancia) */
  buscar(q, { idServicio, marca, modelo, anio, limit, signal } = {}) {
    return apiRequest("/buscarrefacciones", {
      params: {
        q: q || undefined,
        idServicio: idServicio || undefined,
        marca: marca || undefined,
        modelo: modelo || undefined,
        anio: anio || undefined,
        limit,
      },
      signal,
    });
  },

  /** Backend: GET /refaccionesfrecuentes/:idServicio?limit (vinculada primero, luego co-ocurrencia en ventas) */
  frecuentes(idServicio, { limit, signal } = {}) {
    return apiRequest(`/refaccionesfrecuentes/${encodeURIComponent(idServicio)}`, { params: { limit }, signal });
  },
};
