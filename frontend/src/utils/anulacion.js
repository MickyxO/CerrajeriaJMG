// Reglas de anulación de ventas compartidas por Ventas, Detalle de venta y Caja.

export const MOTIVO_ANULACION_MIN = 3;

export function esUsuarioAdmin(user) {
  const rol = String(user?.rol ?? user?.Rol ?? "").trim().toLowerCase();
  return rol === "admin" || rol === "administrador";
}

function claveDia(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// Pista para el usuario: true si la venta es de un día calendario anterior al de hoy (hora local del equipo).
// La decisión real la toma el backend: también exige administrador si la venta es de un corte ya cerrado.
export function esVentaDiaAnterior(fechaVenta) {
  if (!fechaVenta) return false;
  const dia = claveDia(fechaVenta);
  return dia !== null && dia !== claveDia(new Date());
}

export function motivoAnulacionValido(motivo) {
  return String(motivo ?? "").trim().length >= MOTIVO_ANULACION_MIN;
}

// Texto explicativo del diálogo de anulación según la venta y el usuario.
export function textoAnulacion({ diaAnterior, esEfectivo }) {
  if (!diaAnterior) {
    return "Se regresarán las piezas al inventario y la venta dejará de contar en las ventas de hoy. No se registra ningún movimiento de caja.";
  }
  return esEfectivo
    ? "La venta es de un corte anterior o ya cerrado: se regresarán las piezas al inventario y se registrará hoy una devolución en efectivo que baja el efectivo de la caja abierta. El corte de aquel día no se modifica."
    : "La venta es de un corte anterior o ya cerrado: se regresarán las piezas al inventario y se registrará hoy una devolución que resta de las ventas netas de hoy (no afecta el efectivo).";
}

export const MENSAJE_SOLO_ADMIN = "Solo un administrador puede anular ventas de días anteriores o de un corte de caja ya cerrado.";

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
