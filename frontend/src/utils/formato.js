// Formatos compartidos (dinero, redondeo y fechas/horas) para todas las páginas.

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Moneda MXN con 2 decimales ("$1,234.50"). Valores no numéricos -> "$0.00".
export function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "$0.00";
  return money.format(n);
}

function aFechaValida(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// "11 dic 2026, 3:45 p.m." (caja, dashboard)
export function formatFechaHoraMedia(value) {
  const d = aFechaValida(value);
  if (!d) return "-";
  return d.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

// "11/12/26, 3:45 p.m." (kardex de artículos)
export function formatFechaHoraCorta(value) {
  const d = aFechaValida(value);
  if (!d) return "-";
  return d.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
}

// "11 dic 2026, 03:45 p.m." (ventas, tickets)
export function formatFechaHoraDetallada(value) {
  const d = aFechaValida(value);
  if (!d) return "-";
  return d.toLocaleString("es-MX", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
