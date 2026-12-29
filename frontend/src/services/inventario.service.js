import { apiRequest } from "./api";

export const inventarioService = {
  /** Backend: GET /getmovimientosinventario?idItem&fechaInicio&fechaFin&limit */
  getMovimientos({ idItem, fechaInicio, fechaFin, limit } = {}) {
    return apiRequest("/getmovimientosinventario", {
      params: { idItem, fechaInicio, fechaFin, limit },
    });
  },

  /** Backend: POST /postajustestock */
  ajustarStock({ idItem, nuevoStockActual, idUsuario, comentario } = {}) {
    return apiRequest("/postajustestock", {
      method: "POST",
      body: { idItem, nuevoStockActual, idUsuario, comentario },
    });
  },

  /** Backend: POST /postdesperdicio */
  registrarDesperdicio({ idItem, cantidad, idUsuario, motivo } = {}) {
    return apiRequest("/postdesperdicio", {
      method: "POST",
      body: { idItem, cantidad, idUsuario, motivo },
    });
  },

  /** Backend: POST /postconsumorefaccion - Vincula una refacción a un servicio y descuenta su stock */
  registrarConsumoRefaccion({ idItemRefaccion, idItemServicio, cantidad, idUsuario, motivo } = {}) {
    return apiRequest("/postconsumorefaccion", {
      method: "POST",
      body: { idItemRefaccion, idItemServicio, cantidad, idUsuario, motivo },
    });
  },

  /** Backend: POST /postentradamercancia - Registra entrada de mercancía de varios productos */
  registrarEntrada({ lineas, idUsuario, nota, compras } = {}) {
    const body = { lineas, idUsuario, nota };
    if (Array.isArray(compras) && compras.length > 0) {
      body.compras = compras;
    }
    return apiRequest("/postentradamercancia", {
      method: "POST",
      body,
    });
  },
};
