// Helper para obtener código corto visual a partir del nombre del item residencial
export function getShortResidentialCode(nombre) {
  if (!nombre) return "";
  let clean = String(nombre).trim();
  clean = clean.replace(/^(duplicado\s+)?casa\s+(puntos\s+|tetra\s+|rectangular\s+)?/i, "");
  clean = clean.replace(/^(llave\s+|duplicado\s+)/i, "");
  return clean.trim() || nombre;
}

// Helper para encontrar un modelo residencial específico en el catálogo de inventario
export function findResidentialItem(articulos, searchCode) {
  if (!articulos || articulos.length === 0 || !searchCode) return null;
  const code = searchCode.trim().toLowerCase();
  const codeAlphanum = code.replace(/[^a-z0-9]/g, "");

  // Filtrar candidatos para dar prioridad a llaves residenciales (evitar chapas de $400+)
  const candidates = articulos.filter((it) => {
    const nombre = (it.Nombre || "").toLowerCase();
    if (nombre.includes("barra ") || nombre.includes("chapa ") || nombre.includes("cerrojo")) return false;
    if (Number(it.PrecioVenta) > 250) return false;
    return true;
  });

  const poolToSearch = candidates.length > 0 ? candidates : articulos;

  // 1. Exact match en Nombre (ej: "R52")
  let found = poolToSearch.find(
    (it) => it.Nombre && it.Nombre.trim().toLowerCase() === code
  );
  if (found) return found;

  // 2. Exact Alphanumeric match (ej: "CASA R52" vs "r52")
  found = poolToSearch.find((it) => {
    if (!it.Nombre) return false;
    return it.Nombre.toLowerCase().replace(/[^a-z0-9]/g, "") === codeAlphanum;
  });
  if (found) return found;

  // 3. Match de nombre estándar: empieza con "CASA " o "LLAVE " y tiene la palabra exacta (excluyendo "colores" o "hueca")
  found = poolToSearch.find((it) => {
    if (!it.Nombre) return false;
    const lower = it.Nombre.toLowerCase();
    const words = lower.split(/[\s\-_/.]+/);
    const isPlain = !lower.includes("colores") && !lower.includes("hueca");
    return isPlain && (words.includes(code) || words.includes(codeAlphanum));
  });
  if (found) return found;

  // 4. Word match general
  found = poolToSearch.find((it) => {
    if (!it.Nombre) return false;
    const words = it.Nombre.toLowerCase().split(/[\s\-_/.]+/);
    return words.includes(code) || words.includes(codeAlphanum);
  });
  if (found) return found;

  // 5. Clean Alphanumeric includes (ej: 'Casa puntos TOV 9D' contains 'tov9d')
  found = poolToSearch.find((it) => {
    if (!it.Nombre) return false;
    const clean = it.Nombre.toLowerCase().replace(/[^a-z0-9]/g, "");
    return clean.includes(codeAlphanum);
  });
  if (found) return found;

  // 6. Match en Código de Ubicación
  found = poolToSearch.find((it) => {
    const u = (it.CodigoUbicacion || "").toLowerCase().trim();
    return u === code || u === codeAlphanum;
  });

  return found || null;
}
