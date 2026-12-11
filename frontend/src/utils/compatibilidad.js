// Utilidades para formatear y evaluar compatibilidad vehicular de artículos.

export const ANIO_MINIMO_VEHICULO = 1950;

export function obtenerAnioMaximoVehiculo() {
  return new Date().getFullYear() + 2;
}

/**
 * Formatea una fila de compatibilidad a texto legible.
 * Ejemplos: "Honda Civic 2006-2011", "Honda Civic 2015", "Honda 2010+", "Honda".
 */
export function formatearCompatibilidadFila(comp) {
  if (!comp) return "";
  const marca = String(comp.Marca ?? comp.marca ?? "").trim();
  const modelo = String(comp.Modelo ?? comp.modelo ?? "").trim();
  const desde = comp.AnioDesde ?? comp.anioDesde ?? comp.anio_desde ?? null;
  const hasta = comp.AnioHasta ?? comp.anioHasta ?? comp.anio_hasta ?? null;

  const partes = [];
  if (marca) partes.push(marca);
  if (modelo) partes.push(modelo);

  if (desde != null && hasta != null) {
    partes.push(Number(desde) === Number(hasta) ? String(desde) : `${desde}-${hasta}`);
  } else if (desde != null) {
    partes.push(`${desde}+`);
  } else if (hasta != null) {
    partes.push(`hasta ${hasta}`);
  }

  return partes.join(" ");
}

/**
 * Devuelve un resumen corto de compatibilidades para tarjetas y resultados de búsqueda.
 * Si el artículo no tiene filas en `Compatibilidades`, recurre a `fallbackMarca`.
 */
export function resumirCompatibilidades(compatibilidades, fallbackMarca = "", maxMostrar = 2) {
  if (Array.isArray(compatibilidades) && compatibilidades.length > 0) {
    const textos = compatibilidades.map(formatearCompatibilidadFila).filter(Boolean);
    if (textos.length > 0) {
      const visibles = textos.slice(0, maxMostrar).join(" · ");
      const restantes = textos.length - maxMostrar;
      return restantes > 0 ? `${visibles} +${restantes}` : visibles;
    }
  }
  return String(fallbackMarca || "").trim();
}

export function tieneFiltroVehiculo(vehiculo) {
  if (!vehiculo) return false;
  return Boolean(
    String(vehiculo.marca || "").trim() ||
      String(vehiculo.modelo || "").trim() ||
      String(vehiculo.anio || "").trim()
  );
}

/**
 * Evalúa si un artículo es compatible con un vehículo seleccionado en el POS.
 * Retorna:
 * - "compatible": coincide con al menos una fila registrada en `Compatibilidades`.
 * - "sin_datos": el artículo no tiene compatibilidades registradas (se muestra después).
 * - "incompatible": tiene compatibilidades registradas pero ninguna coincide.
 */
export function evaluarCompatibilidadVehiculo(item, vehiculo) {
  if (!tieneFiltroVehiculo(vehiculo)) return "sin_datos";

  const lista = Array.isArray(item?.Compatibilidades) ? item.Compatibilidades : [];
  if (lista.length === 0) return "sin_datos";

  const marcaBuscada = String(vehiculo.marca || "").trim().toLowerCase();
  const modeloBuscado = String(vehiculo.modelo || "").trim().toLowerCase();
  const anioRaw = String(vehiculo.anio || "").trim();
  const anioBuscado = anioRaw ? Number(anioRaw) : null;

  const coincide = lista.some((c) => {
    const cMarca = String(c.Marca ?? c.marca ?? "").trim().toLowerCase();
    const cModelo = String(c.Modelo ?? c.modelo ?? "").trim().toLowerCase();
    const cDesde = c.AnioDesde ?? c.anioDesde ?? c.anio_desde ?? null;
    const cHasta = c.AnioHasta ?? c.anioHasta ?? c.anio_hasta ?? null;

    if (marcaBuscada && cMarca !== marcaBuscada) {
      return false;
    }
    if (modeloBuscado && cModelo && cModelo !== modeloBuscado && !cModelo.includes(modeloBuscado)) {
      return false;
    }
    if (anioBuscado !== null && Number.isFinite(anioBuscado)) {
      if (cDesde !== null && Number(cDesde) > anioBuscado) return false;
      if (cHasta !== null && Number(cHasta) < anioBuscado) return false;
    }
    return true;
  });

  return coincide ? "compatible" : "incompatible";
}
