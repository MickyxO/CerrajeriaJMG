import { formatMoney } from "./formato";

// Reglas de anulación de ventas compartidas por Ventas, Detalle de venta y Caja.

export const MOTIVO_ANULACION_MIN = 3;

export function esUsuarioAdmin(user) {
  const rol = String(user?.rol ?? user?.Rol ?? "").trim().toLowerCase();
  return rol === "admin" || rol === "administrador";
}

export function motivoAnulacionValido(motivo) {
  return String(motivo ?? "").trim().length >= MOTIVO_ANULACION_MIN;
}

// Texto explicativo del diálogo de anulación según la respuesta de GET /getanulacionprevia/:id.
export function textoAnulacion(previa) {
  const datos = previa?.data ?? previa;
  if (!datos) return "";

  if (datos.puedeAnular === false) {
    return datos.motivoBloqueo || "Esta venta no se puede anular.";
  }

  if (!datos.conDevolucion) {
    return "Las piezas regresan al inventario y la venta deja de contar en las ventas de hoy. No se registra ningún movimiento de caja.";
  }

  const totalFmt = formatMoney(datos.total);
  if (datos.esEfectivo) {
    return `Esta venta es de un corte ya cerrado. Las piezas regresan al inventario y hoy se registra una devolución de ${totalFmt} en efectivo: saca ese dinero de la caja. El corte anterior no cambia.`;
  }

  const metodo = datos.metodoPago || "otro método";
  return `Esta venta es de un corte ya cerrado. Las piezas regresan al inventario y hoy se registra una devolución de ${totalFmt} por ${metodo}, que se resta de las ventas de hoy. El efectivo de la caja no cambia.`;
}

// Fuente única de texto, estilo y permiso de confirmación para los tres diálogos de anulación.
export function estadoAvisoAnulacion({ previa, cargando, error }) {
  if (cargando || (!previa && !error)) {
    return {
      tipo: "cargando",
      texto: "Revisando qué pasará con el dinero…",
      puedeConfirmar: false,
      claseCaja: "bg-slate-100 border-slate-200 text-slate-600",
    };
  }

  if (error) {
    return {
      tipo: "error",
      texto: "No se pudo revisar la venta.",
      puedeConfirmar: false,
      claseCaja: "bg-rose-100 border-rose-200 text-rose-800",
    };
  }

  if (previa.puedeAnular === false) {
    return {
      tipo: "bloqueado",
      texto: previa.motivoBloqueo || "Esta venta no se puede anular.",
      puedeConfirmar: false,
      claseCaja: "bg-amber-50 border-amber-200 text-amber-900",
    };
  }

  return {
    tipo: previa.conDevolucion ? "devolucion" : "sin_devolucion",
    texto: textoAnulacion(previa),
    puedeConfirmar: true,
    claseCaja: previa.conDevolucion
      ? "bg-amber-50 border-amber-200 text-amber-900"
      : "bg-white/70 border-rose-200 text-rose-800",
  };
}

export function formatoFechaAnulacion(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
