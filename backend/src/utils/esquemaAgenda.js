// Sentencias idempotentes de esquema para el módulo de Agenda (citas y pendientes con clientes).
// Se ejecutan una por una desde ensureDatabaseSchema() en backend/src/config/db.js.

const SENTENCIAS_ESQUEMA_AGENDA = [
  `CREATE TABLE IF NOT EXISTS agenda (
    id_agenda SERIAL PRIMARY KEY,
    tipo VARCHAR(12) NOT NULL CHECK (tipo IN ('CITA', 'COTIZACION', 'PENDIENTE')),
    fecha_hora TIMESTAMP NOT NULL,
    cliente VARCHAR(120) NOT NULL,
    telefono VARCHAR(15),
    asunto VARCHAR(300) NOT NULL,
    monto NUMERIC(12,2),
    estado VARCHAR(10) NOT NULL DEFAULT 'ABIERTO' CHECK (estado IN ('ABIERTO', 'HECHO', 'CANCELADO')),
    id_usuario INT,
    fecha_registro TIMESTAMP NOT NULL DEFAULT timezone('UTC', now()),
    id_usuario_cierre INT,
    fecha_cierre TIMESTAMP
  )`,
  "CREATE INDEX IF NOT EXISTS ix_agenda_estado_fecha_hora ON agenda (estado, fecha_hora)",
  "ALTER TABLE agenda ADD COLUMN IF NOT EXISTS recordado_en TIMESTAMP",
];

module.exports = {
  SENTENCIAS_ESQUEMA_AGENDA,
};
