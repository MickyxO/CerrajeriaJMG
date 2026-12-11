// Búsqueda local tolerante (respaldo cuando el servidor no responde): ignora acentos y mayúsculas,
// prioriza coincidencia exacta de código de barras, aplica filtro opcional de vehículo y ordena por relevancia.

import { evaluarCompatibilidadVehiculo, tieneFiltroVehiculo } from "./compatibilidad";

export function normalizarBusqueda(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function buscarRefaccionesLocal(articulos, consulta, limite = 30, vehiculo = null) {
  const consultaLimpia = String(consulta || "").trim();
  const hayVehiculo = tieneFiltroVehiculo(vehiculo);

  if (!consultaLimpia && !hayVehiculo) return (articulos || []).slice(0, limite);

  const tokens = consultaLimpia
    ? [...new Set(normalizarBusqueda(consultaLimpia).split(" ").filter(Boolean))]
    : [];
  if (consultaLimpia && tokens.length === 0 && !hayVehiculo) return [];

  const codigoBuscado = consultaLimpia.toLowerCase();

  return (articulos || [])
    .map((it) => {
      const estadoVeh = hayVehiculo ? evaluarCompatibilidadVehiculo(it, vehiculo) : "sin_datos";
      if (estadoVeh === "incompatible") return null;

      const codigoBarras = String(it.CodigoBarras || "").trim().toLowerCase();
      const esCodigoExacto = Boolean(codigoBuscado) && codigoBarras !== "" && codigoBarras === codigoBuscado;

      let puntos = 0;
      if (tokens.length > 0) {
        const texto = normalizarBusqueda(
          `${it.Nombre || ""} ${it.Descripcion || ""} ${it.CompatibilidadMarca || ""} ${it.CodigoUbicacion || ""} ${it.CodigoBarras || ""} ${it.NombreCategoria || ""} ${it.IdItem || ""}`
        );
        const palabras = texto.split(" ").filter(Boolean);
        for (const t of tokens) {
          if (!texto.includes(t)) continue;
          puntos += 1;
          if (palabras.some((p) => p.startsWith(t))) puntos += 0.5;
          if (palabras.includes(t)) puntos += 0.5;
        }
      }

      if (esCodigoExacto) puntos += 100;
      if (estadoVeh === "compatible") puntos += 4;

      if (consultaLimpia && puntos <= 0 && !esCodigoExacto) return null;

      return {
        it: { ...it, CompatibleVehiculo: estadoVeh === "compatible", CoincidenciaCodigoBarras: esCodigoExacto },
        esCodigoExacto: esCodigoExacto ? 1 : 0,
        esCompatible: estadoVeh === "compatible" ? 1 : 0,
        puntos,
      };
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        b.esCodigoExacto - a.esCodigoExacto ||
        b.esCompatible - a.esCompatible ||
        b.puntos - a.puntos ||
        String(a.it.Nombre).localeCompare(String(b.it.Nombre))
    )
    .slice(0, limite)
    .map((x) => x.it);
}
