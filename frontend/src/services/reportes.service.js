import { apiRequest } from "./api";

export const reportesService = {
  getResumenGeneral({ range = "7d" } = {}) {
    return apiRequest("/reportes/resumen-general", { params: { range } });
  },

  compararMeses({ mesA, mesB, mismosDias = true } = {}) {
    return apiRequest("/reportes/comparar-meses", { params: { mesA, mesB, mismosDias } });
  },

  getBestSellers({ range = "7d", limit = 10, orden = "ingresos" } = {}) {
    return apiRequest("/reportes/best-sellers", { params: { range, limit, orden } });
  },

  getWorstSellers({ range = "7d", limit = 10, incluyeInactivos = false } = {}) {
    return apiRequest("/reportes/worst-sellers", { params: { range, limit, incluyeInactivos } });
  },

  getReporteItem(idItem, { range = "7d" } = {}) {
    return apiRequest(`/reportes/item/${idItem}`, { params: { range } });
  },

  getStockEstancado({ minDias, limit = 15, idCategoria, soloConStock = true } = {}) {
    return apiRequest("/reportes/stock-estancado", {
      params: { minDias, limit, idCategoria, soloConStock },
    });
  },
};
