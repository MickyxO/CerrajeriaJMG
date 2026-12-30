import { apiRequest } from "./api";

export const agendaService = {
  /** GET /getagenda -> { hoy, registros } */
  listar({ signal } = {}) {
    return apiRequest("/getagenda", { signal });
  },

  /** GET /getagendahistorial?buscar=&pagina=1 -> { registros, hayMas } */
  historial({ buscar, pagina = 1, signal } = {}) {
    return apiRequest("/getagendahistorial", {
      params: {
        buscar: buscar && buscar.trim() ? buscar.trim() : undefined,
        pagina,
      },
      signal,
    });
  },

  /** GET /getcitasatendidas?desde=YYYY-MM-DD&hasta=YYYY-MM-DD -> { registros } */
  citasAtendidas({ desde, hasta, signal } = {}) {
    return apiRequest("/getcitasatendidas", {
      params: { desde, hasta },
      signal,
    });
  },

  /** POST /postagenda -> registro creado */
  crear(datos) {
    return apiRequest("/postagenda", {
      method: "POST",
      body: datos,
    });
  },

  /** PUT /putagenda/:id -> registro actualizado */
  actualizar(id, datos) {
    return apiRequest(`/putagenda/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: datos,
    });
  },

  /** POST /cerraragenda/:id -> registro cerrado */
  cerrar(id, estado) {
    return apiRequest(`/cerraragenda/${encodeURIComponent(id)}`, {
      method: "POST",
      body: { estado },
    });
  },

  /** POST /reabriragenda/:id -> registro reabierto */
  reabrir(id) {
    return apiRequest(`/reabriragenda/${encodeURIComponent(id)}`, {
      method: "POST",
    });
  },
};
