// Normalizar clasificación
export function normalizeClasif(clasif) {
  if (!clasif) return "";
  const s = String(clasif).trim().toLowerCase();
  if (s.startsWith("auto")) return "Automotriz";
  if (s.startsWith("resid")) return "Residencial";
  if (s.startsWith("acce")) return "Accesorios";
  if (s.startsWith("serv")) return "Servicios";
  return String(clasif).trim();
}
