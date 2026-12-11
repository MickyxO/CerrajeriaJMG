// Normaliza texto para comparar nombres (minúsculas, sin acentos ni espacios sobrantes).
export function normalizarNombre(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Nombres (normalizados) que identifican al servicio genérico del "servicio rápido" del POS.
const NOMBRES_SERVICIO_GENERAL = new Set(["servicio general", "servicio rapido"]);

export function esItemServicioGeneral(it) {
  return Boolean(it) && isServiceFlag(it.EsServicio) && NOMBRES_SERVICIO_GENERAL.has(normalizarNombre(it.Nombre));
}

export function isServiceFlag(value) {
  if (value === true || value === false) return value;
  if (typeof value === "number") return value === 1;
  const s = String(value ?? "").trim().toLowerCase();
  return s === "1" || s === "true" || s === "yes" || s === "y";
}
