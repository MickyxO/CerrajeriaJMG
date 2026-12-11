// Expresiones SQL compartidas entre el esquema (índice) y el servicio de búsqueda de refacciones.
// La expresión del índice GIN y la de la consulta deben ser idénticas para que PostgreSQL use el índice.

// Texto buscable de un artículo (con `||`, que es inmutable, a diferencia de concat_ws).
// Si `alias` está vacío se omiten calificadores de tabla (requerido en expresiones de CREATE INDEX).
function sqlTextoBuscable(alias = "i") {
    const p = alias ? `${alias}.` : "";
    return `(COALESCE(${p}nombre, '') || ' ' || COALESCE(${p}descripcion, '') || ' ' || COALESCE(${p}compatibilidad_marca, '') || ' ' || COALESCE(${p}codigo_ubicacion, ''))`;
}

// Con pg_trgm + unaccent: texto sin acentos y en minúsculas.
function sqlTextoNormalizadoTrgm(alias = "i") {
    return `f_unaccent(lower(${sqlTextoBuscable(alias)}))`;
}

function sqlNombreNormalizadoTrgm(alias = "i") {
    const p = alias ? `${alias}.` : "";
    return `f_unaccent(lower(COALESCE(${p}nombre, '')))`;
}

const ACENTOS_ORIGEN = "áàäâãéèëêíìïîóòöôõúùüûñÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑ";
const ACENTOS_DESTINO = "aaaaaeeeeiiiiooooouuuunAAAAAEEEEIIIIOOOOOUUUUN";

// Fallback sin extensiones: translate() de acentos + lower().
function sqlTextoNormalizadoSimple(alias = "i") {
    return `lower(translate(${sqlTextoBuscable(alias)}, '${ACENTOS_ORIGEN}', '${ACENTOS_DESTINO}'))`;
}

function sqlNombreNormalizadoSimple(alias = "i") {
    const p = alias ? `${alias}.` : "";
    return `lower(translate(COALESCE(${p}nombre, ''), '${ACENTOS_ORIGEN}', '${ACENTOS_DESTINO}'))`;
}

// Sentencias de esquema (cada una idempotente y tolerante a fallos; db.js las ejecuta una por una).
const SENTENCIAS_ESQUEMA_BUSQUEDA = [
    "CREATE EXTENSION IF NOT EXISTS pg_trgm",
    "CREATE EXTENSION IF NOT EXISTS unaccent",
    // Función inmutable solo si la extensión unaccent quedó instalada.
    `DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'unaccent') THEN
    EXECUTE $e$CREATE OR REPLACE FUNCTION f_unaccent(text) RETURNS text AS $f$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $f$ LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT$e$;
  END IF;
END $$`,
    // Índice GIN trigram solo si pg_trgm, unaccent y f_unaccent(text) existen.
    `DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm')
     AND EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'unaccent')
     AND to_regprocedure('f_unaccent(text)') IS NOT NULL THEN
    EXECUTE $e$CREATE INDEX IF NOT EXISTS ix_items_busqueda_trgm ON items USING GIN ((${sqlTextoNormalizadoTrgm("")}) gin_trgm_ops)$e$;
  END IF;
END $$`,
];

// Normaliza el texto de búsqueda: minúsculas, sin acentos y solo letras/dígitos separados por espacio.
function normalizarTextoBusqueda(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

module.exports = {
    sqlTextoBuscable,
    sqlTextoNormalizadoTrgm,
    sqlTextoNormalizadoSimple,
    sqlNombreNormalizadoTrgm,
    sqlNombreNormalizadoSimple,
    SENTENCIAS_ESQUEMA_BUSQUEDA,
    normalizarTextoBusqueda,
};
