// Sentencias idempotentes de esquema para el módulo de Compras (lista de faltantes y pedidos especiales).
// Se ejecutan una por una desde ensureDatabaseSchema() en backend/src/config/db.js.

const SENTENCIAS_ESQUEMA_COMPRAS = [
  `CREATE TABLE IF NOT EXISTS compras (
    id_compra SERIAL PRIMARY KEY,
    id_item INT,
    descripcion VARCHAR(200) NOT NULL,
    cantidad INT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    nota VARCHAR(200),
    cliente VARCHAR(120),
    telefono VARCHAR(15),
    estado VARCHAR(10) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'COMPRADO', 'RECIBIDO', 'CANCELADO')),
    id_usuario INT,
    fecha_registro TIMESTAMP NOT NULL DEFAULT timezone('UTC', now()),
    id_usuario_estado INT,
    fecha_estado TIMESTAMP
  )`,
  "CREATE INDEX IF NOT EXISTS ix_compras_estado_fecha_registro ON compras (estado, fecha_registro)",
  "CREATE UNIQUE INDEX IF NOT EXISTS ux_compras_item_pendiente ON compras (id_item) WHERE estado = 'PENDIENTE' AND id_item IS NOT NULL AND cliente IS NULL",
];

module.exports = {
  SENTENCIAS_ESQUEMA_COMPRAS,
};
