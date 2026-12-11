// Búsqueda local tolerante (respaldo cuando el servidor no responde): ignora acentos y mayúsculas,
// coincide por CUALQUIER palabra y ordena por número de coincidencias.

export function normalizarBusqueda(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function buscarRefaccionesLocal(articulos, consulta, limite = 30) {
  const consultaLimpia = String(consulta || "").trim();
  if (!consultaLimpia) return (articulos || []).slice(0, limite);

  const tokens = [...new Set(normalizarBusqueda(consultaLimpia).split(" ").filter(Boolean))];
  if (tokens.length === 0) return [];

  return (articulos || [])
    .map((it) => {
      const texto = normalizarBusqueda(
        `${it.Nombre || ""} ${it.Descripcion || ""} ${it.CompatibilidadMarca || ""} ${it.CodigoUbicacion || ""} ${it.NombreCategoria || ""} ${it.IdItem || ""}`
      );
      const palabras = texto.split(" ").filter(Boolean);
      let puntos = 0;
      for (const t of tokens) {
        if (!texto.includes(t)) continue;
        puntos += 1;
        if (palabras.some((p) => p.startsWith(t))) puntos += 0.5;
        if (palabras.includes(t)) puntos += 0.5;
      }
      return { it, puntos };
    })
    .filter((x) => x.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos || String(a.it.Nombre).localeCompare(String(b.it.Nombre)))
    .slice(0, limite)
    .map((x) => x.it);
}
