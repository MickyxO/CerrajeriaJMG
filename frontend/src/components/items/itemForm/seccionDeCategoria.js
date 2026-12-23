/**
 * Sección del formulario que corresponde a la categoría de un producto:
 * "AUTOMOTRIZ", "RESIDENCIAL" o null si la categoría no lo indica.
 */
export function seccionDeCategoria(categorias, idCategoria) {
  const categoria = categorias.find((c) => Number(c.IdCategoria ?? c.id_categoria) === Number(idCategoria));
  const clasificacion = String(categoria?.Clasificacion ?? categoria?.clasificacion ?? "").toLowerCase();
  if (clasificacion.includes("automotriz")) return "AUTOMOTRIZ";
  if (clasificacion.includes("residencial") || clasificacion.includes("accesorio")) return "RESIDENCIAL";
  return null;
}
