import { apiRequest } from "./api";

export const comprasService = {
  /** GET /getcompras -> { compras } */
  listar({ signal } = {}) {
    return apiRequest("/getcompras", { signal });
  },

  /** GET /getsugerenciascompras -> { sugerencias } */
  sugerencias({ signal } = {}) {
    return apiRequest("/getsugerenciascompras", { signal });
  },

  /** POST /postcompra -> registro creado */
  crear(datos) {
    return apiRequest("/postcompra", {
      method: "POST",
      body: datos,
    });
  },

  /** PUT /putcompra/:id -> registro actualizado */
  actualizar(id, datos) {
    return apiRequest(`/putcompra/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: datos,
    });
  },

  /** POST /estadocompra/:id -> registro con nuevo estado */
  cambiarEstado(id, estado) {
    return apiRequest(`/estadocompra/${encodeURIComponent(id)}`, {
      method: "POST",
      body: { estado },
    });
  },
};
