import { normalizarBusqueda } from "./busquedaRefacciones";

const cacheTextoArticulo = new WeakMap();

/**
 * Prepara una consulta de búsqueda: separa palabras normalizadas (sin acentos ni símbolos)
 * y elimina duplicados. Una consulta con solo símbolos produce `palabras` vacío y no coincide con nada.
 */
export function prepararConsulta(texto) {
  const cruda = String(texto ?? "").trim();
  const crudaLower = cruda.toLowerCase();
  const normalizada = normalizarBusqueda(cruda);
  const palabras = normalizada
    ? [...new Set(normalizada.split(" ").filter(Boolean))]
    : [];

  return {
    cruda,
    crudaLower,
    normalizada,
    palabras,
    vacia: cruda.length === 0,
  };
}

function construirTextoBaseArticulo(articulo) {
  const partes = [
    articulo.Nombre,
    articulo.CompatibilidadMarca,
    articulo.NombreCategoria,
    articulo.CodigoUbicacion,
    articulo.TipoChip,
    articulo.Frecuencia,
    articulo.CodigoBarras ?? articulo.codigo_barras,
  ];

  if (Array.isArray(articulo.Compatibilidades)) {
    for (const comp of articulo.Compatibilidades) {
      if (!comp || typeof comp !== "object") continue;
      if (comp.Marca ?? comp.marca) partes.push(comp.Marca ?? comp.marca);
      if (comp.Modelo ?? comp.modelo) partes.push(comp.Modelo ?? comp.modelo);
    }
  }

  return normalizarBusqueda(partes.filter(Boolean).join(" "));
}

function obtenerTextoNormalizadoArticulo(articulo, nombreCategoriaExtra = "") {
  if (!articulo || typeof articulo !== "object") return "";

  let base = cacheTextoArticulo.get(articulo);
  if (base === undefined) {
    base = construirTextoBaseArticulo(articulo);
    cacheTextoArticulo.set(articulo, base);
  }

  if (!articulo.NombreCategoria && nombreCategoriaExtra) {
    const catNorm = normalizarBusqueda(nombreCategoriaExtra);
    if (catNorm) return `${base} ${catNorm}`.trim();
  }

  return base;
}

/**
 * Comprueba si un artículo coincide con la consulta preparada (o texto):
 * - Consulta con solo símbolos no coincide con nada.
 * - Coincide si la consulta completa es exactamente el IdItem.
 * - Coincide si el código de barras o la coordenada contienen la consulta tal como se escribió.
 * - Coincide si TODAS las palabras aparecen en cualquier orden (incluso como subcadena)
 *   en nombre, marca, categoría, coordenada, chip, frecuencia, código de barras y compatibilidades.
 */
export function coincideArticulo(articulo, consulta, opciones = null) {
  if (!articulo) return false;

  const q = typeof consulta === "string" ? prepararConsulta(consulta) : consulta;
  if (!q || q.palabras.length === 0) return false;

  const idStr = String(articulo.IdItem ?? articulo.id_item ?? "").trim();
  if (idStr !== "" && idStr === q.cruda) return true;

  const codigoBarras = String(articulo.CodigoBarras ?? articulo.codigo_barras ?? "")
    .trim()
    .toLowerCase();
  if (codigoBarras && (codigoBarras === q.crudaLower || codigoBarras.includes(q.crudaLower))) {
    return true;
  }

  const coordenada = String(articulo.CodigoUbicacion ?? "").trim().toLowerCase();
  if (coordenada && (coordenada === q.crudaLower || coordenada.includes(q.crudaLower))) {
    return true;
  }

  const nombreCategoriaExtra = opciones?.nombreCategoria || "";
  const textoArticulo = obtenerTextoNormalizadoArticulo(articulo, nombreCategoriaExtra);

  return q.palabras.every((palabra) => textoArticulo.includes(palabra));
}
