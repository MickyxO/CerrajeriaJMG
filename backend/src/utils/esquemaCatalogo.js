// Sentencias idempotentes de esquema para kits de refacciones, compatibilidad vehicular y código de barras.
// Se ejecutan una por una desde ensureDatabaseSchema() en backend/src/config/db.js.

const SENTENCIAS_ESQUEMA_CATALOGO = [
  // 1) KITS: varias refacciones físicas vinculadas a un servicio
  `CREATE TABLE IF NOT EXISTS item_componentes (
    id_item_componente SERIAL PRIMARY KEY,
    id_item_padre INT NOT NULL REFERENCES items(id_item) ON DELETE CASCADE,
    id_item_hijo INT NOT NULL REFERENCES items(id_item),
    cantidad INT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    orden INT NOT NULL DEFAULT 0,
    UNIQUE (id_item_padre, id_item_hijo)
  )`,
  "CREATE INDEX IF NOT EXISTS ix_item_componentes_padre ON item_componentes (id_item_padre, orden)",
  // Migración idempotente: copia la refacción vinculada legada (items.id_item_refaccion) si aún no existe en item_componentes
  `INSERT INTO item_componentes (id_item_padre, id_item_hijo, cantidad, orden)
   SELECT i.id_item, i.id_item_refaccion, GREATEST(COALESCE(i.cantidad_refaccion, 1), 1), 0
   FROM items i
   INNER JOIN items h ON h.id_item = i.id_item_refaccion
   WHERE i.id_item_refaccion IS NOT NULL
     AND i.id_item <> i.id_item_refaccion
     AND COALESCE(h.es_servicio, FALSE) = FALSE
     AND NOT EXISTS (
       SELECT 1 FROM item_componentes ic
       WHERE ic.id_item_padre = i.id_item
         AND ic.id_item_hijo = i.id_item_refaccion
     )
   ON CONFLICT (id_item_padre, id_item_hijo) DO NOTHING`,

  // 2) COMPATIBILIDAD VEHICULAR: marca / modelo / rango de años por artículo
  `CREATE TABLE IF NOT EXISTS item_compatibilidad (
    id SERIAL PRIMARY KEY,
    id_item INT NOT NULL REFERENCES items(id_item) ON DELETE CASCADE,
    marca TEXT NOT NULL,
    modelo TEXT NULL,
    anio_desde INT NULL,
    anio_hasta INT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS ix_item_compatibilidad_item ON item_compatibilidad (id_item)",
  "CREATE INDEX IF NOT EXISTS ix_item_compatibilidad_marca ON item_compatibilidad (lower(marca))",
  // Migración idempotente desde items.compatibilidad_marca (texto separado por comas) cuando aún no hay filas para ese item
  `INSERT INTO item_compatibilidad (id_item, marca, modelo, anio_desde, anio_hasta)
   SELECT DISTINCT i.id_item, TRIM(m.marca_parte), NULL::TEXT, NULL::INT, NULL::INT
   FROM items i
   CROSS JOIN LATERAL unnest(string_to_array(i.compatibilidad_marca, ',')) AS m(marca_parte)
   WHERE i.compatibilidad_marca IS NOT NULL
     AND TRIM(i.compatibilidad_marca) <> ''
     AND TRIM(m.marca_parte) <> ''
     AND NOT EXISTS (
       SELECT 1 FROM item_compatibilidad ic
       WHERE ic.id_item = i.id_item
     )`,

  // 3) CÓDIGO DE BARRAS: columna opcional + índice único parcial para no vacíos
  "ALTER TABLE items ADD COLUMN IF NOT EXISTS codigo_barras TEXT",
  "CREATE UNIQUE INDEX IF NOT EXISTS ux_items_codigo_barras ON items (codigo_barras) WHERE codigo_barras IS NOT NULL AND codigo_barras <> ''",
];

module.exports = {
  SENTENCIAS_ESQUEMA_CATALOGO,
};
