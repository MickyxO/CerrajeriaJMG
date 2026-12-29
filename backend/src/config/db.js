const fs = require('fs');
const path = require('path');
const { SENTENCIAS_ESQUEMA_BUSQUEDA } = require('../utils/busquedaRefacciones');
const { SENTENCIAS_ESQUEMA_CATALOGO } = require('../utils/esquemaCatalogo');
const { SENTENCIAS_ESQUEMA_AGENDA } = require('../utils/esquemaAgenda');
const { SENTENCIAS_ESQUEMA_COMPRAS } = require('../utils/esquemaCompras');

if (!process.env.DATABASE_URL) {
  const envCandidates = [
    // Configuración por máquina (Electron: %APPDATA%\CerrajeriaJMG\config.env). Tiene prioridad.
    process.env.JMG_CONFIG_PATH,
    path.resolve(__dirname, '../../.env'),
    path.join(process.resourcesPath || '', '.env'),
    path.resolve(process.cwd(), '.env'),
  ];
  for (const candidate of envCandidates) {
    if (candidate && fs.existsSync(candidate)) {
      require('dotenv').config({ path: candidate });
      if (process.env.DATABASE_URL) break;
    }
  }
}
if (!process.env.DATABASE_URL) {
  require('dotenv').config();
}

const { Pool, types } = require('pg');
const dns = require('dns');

// Parsear TIMESTAMP WITHOUT TIME ZONE (OID 1114) como fecha UTC
// Dado que la base de datos almacena los instantes en UTC (vía timezone('UTC', now())),
// evitamos que node-postgres lo interprete erróneamente en la zona local del servidor sumando offset duplicado.
types.setTypeParser(1114, (stringValue) => {
  if (!stringValue) return null;
  if (/[zZ]|[+-]\d{2}(?::?\d{2})?$/.test(stringValue)) {
    return new Date(stringValue);
  }
  return new Date(stringValue.replace(' ', 'T') + 'Z');
});

// Forzar IPv4 para evitar retardos de resolución DNS en Windows localhost
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (error) {
  // Versiones viejas de Node
}

if (!process.env.DATABASE_URL) {
  console.error("❌ ERROR: No se encontró DATABASE_URL en el archivo .env");
  process.exit(1);
}

const sessionTimeZone =
  process.env.DB_TIMEZONE ||
  process.env.APP_TIMEZONE ||
  'America/Mexico_City';

const databaseUrl = new URL(process.env.DATABASE_URL);
databaseUrl.searchParams.delete('channel_binding');

if (sessionTimeZone) {
  const existingOptions = databaseUrl.searchParams.get('options') || '';
  const hasTimeZone = /TimeZone\s*=|timezone\s*=|TimeZone\b/.test(existingOptions);
  if (!hasTimeZone) {
    const nextOptions = `${existingOptions} -c TimeZone=${sessionTimeZone}`.trim();
    databaseUrl.searchParams.set('options', nextOptions);
  }
}

const pool = new Pool({
  connectionString: databaseUrl.toString(),
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  keepAlive: true,
});

if (sessionTimeZone && typeof pool.on === 'function') {
  pool.on('connect', (client) => {
    client
      .query("SELECT set_config('TimeZone', $1, true)", [sessionTimeZone])
      .catch((err) => {
        console.warn('⚠️ No se pudo aplicar DB_TIMEZONE en la sesión:', err.message);
      });
  });
}

async function ensureDatabaseSchema(client) {
  // Cada sentencia se ejecuta por separado: si una falla no se revierten las demás.
  const sentencias = [
    "ALTER TABLE items ADD COLUMN IF NOT EXISTS id_item_refaccion INT REFERENCES items(id_item) ON DELETE SET NULL",
    "ALTER TABLE items ADD COLUMN IF NOT EXISTS cantidad_refaccion INT DEFAULT 1",
    "ALTER TABLE categorias ADD COLUMN IF NOT EXISTS imagen_url TEXT",
    "ALTER TABLE categorias ADD COLUMN IF NOT EXISTS icono VARCHAR(40)",
    "ALTER TABLE categorias ADD COLUMN IF NOT EXISTS color_icono VARCHAR(20)",
    "ALTER TABLE ventas ADD COLUMN IF NOT EXISTS fecha_anulacion TIMESTAMP",
    "ALTER TABLE ventas ADD COLUMN IF NOT EXISTS id_usuario_anulacion INT",
    "ALTER TABLE ventas ADD COLUMN IF NOT EXISTS motivo_anulacion TEXT",
    // TRUE cuando la anulación se hizo con devolución en la caja de hoy (venta de un corte ya cerrado).
    "ALTER TABLE ventas ADD COLUMN IF NOT EXISTS anulada_con_devolucion BOOLEAN NOT NULL DEFAULT FALSE",
    // Subtotal editable como ajuste explícito (ajuste = subtotal − Σ líneas; subtotal_neto = importe + parte del ajuste).
    "ALTER TABLE ventas ADD COLUMN IF NOT EXISTS ajuste NUMERIC(12,2) NOT NULL DEFAULT 0",
    "ALTER TABLE ventas ADD COLUMN IF NOT EXISTS motivo_ajuste TEXT",
    "ALTER TABLE detalle_ventas ADD COLUMN IF NOT EXISTS subtotal_neto NUMERIC(12,2)",
    "ALTER TABLE detalle_ventas ADD COLUMN IF NOT EXISTS costo_unitario_snapshot NUMERIC(12,2)",
    // Idempotencia de /postventa: reintentos con la misma clave no duplican la venta.
    "ALTER TABLE ventas ADD COLUMN IF NOT EXISTS clave_idempotencia TEXT",
    "CREATE UNIQUE INDEX IF NOT EXISTS ux_ventas_clave_idempotencia ON ventas (clave_idempotencia) WHERE clave_idempotencia IS NOT NULL",
    "ALTER TABLE movimientos_caja ADD COLUMN IF NOT EXISTS id_venta INT",
    "ALTER TABLE movimientos_caja ALTER COLUMN id_caja DROP NOT NULL",
    // Las devoluciones de ventas usan tipo_movimiento = 'DEVOLUCION'. Si una instalación tuviera el CHECK
    // por defecto sobre tipo_movimiento, se retira para admitir el valor nuevo (no hace nada si no existe).
    "ALTER TABLE movimientos_caja DROP CONSTRAINT IF EXISTS movimientos_caja_tipo_movimiento_check",
    // Búsqueda tolerante de refacciones (pg_trgm + unaccent + índice GIN). Si faltan permisos para crear
    // las extensiones, el servicio de refacciones usa una estrategia de respaldo sin extensiones.
    ...SENTENCIAS_ESQUEMA_BUSQUEDA,
    // Kits de refacciones (item_componentes), compatibilidad vehicular (item_compatibilidad) y código de barras.
    ...SENTENCIAS_ESQUEMA_CATALOGO,
    // Agenda de citas y pendientes con clientes.
    ...SENTENCIAS_ESQUEMA_AGENDA,
    // Lista de compras y pedidos especiales de clientes.
    ...SENTENCIAS_ESQUEMA_COMPRAS,
  ];

  for (const sentencia of sentencias) {
    try {
      await client.query(sentencia);
    } catch (err) {
      console.warn(`⚠️ Falló la verificación de esquema (${sentencia}):`, err.message);
    }
  }
}

async function corregirHorasCierreAutomatico(client, timeZone = sessionTimeZone) {
  try {
    await client.query(
      `
        UPDATE caja
        SET hora_cierre = GREATEST(
          hora_apertura,
          timezone('UTC', (fecha_apertura + time '23:59:59') AT TIME ZONE $1)
        )
        WHERE estado = 'CERRADA'
          AND id_usuario_cierre IS NULL
          AND hora_cierre = (fecha_apertura + time '20:00:00')
      `,
      [timeZone]
    );
  } catch (err) {
    console.warn('⚠️ No se pudieron corregir horas de cierre automático anteriores:', err.message);
  }
}

// Promesa que se resuelve cuando el esquema ya se verificó (o falló la conexión): el arranque
// del servidor la espera antes de correr tareas que consultan columnas nuevas.
pool.schemaReady = pool.connect()
  .then(async (client) => {
    console.log(`✅ ¡ÉXITO! Conexión local establecida con PostgreSQL (${databaseUrl.hostname}:${databaseUrl.port || 5432}/${databaseUrl.pathname.replace(/^\//, '')})`);
    await ensureDatabaseSchema(client);
    await corregirHorasCierreAutomatico(client);
    client.release();
  })
  .catch((err) => {
    console.error('❌ Error conectando a PostgreSQL local:', err.message);
  });

pool.ensureDatabaseSchema = ensureDatabaseSchema;
pool.corregirHorasCierreAutomatico = corregirHorasCierreAutomatico;

module.exports = pool;