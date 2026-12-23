const pool = require("../../config/db");
const { Caja } = require("../../models/caja/caja.model.js");
const { sqlVentaVigente } = require("../../utils/ventaVigente");
const { sqlDevolucionPrestamo, sqlGastoOperativo } = require("../../utils/gastoOperativo");
const { BUSINESS_TZ } = require("./caja.comun");

// Consultas de caja: abierta, del día, por fecha, historial de cortes y fechas.
// Métodos que se mezclan en el prototipo de CajaService (conservan `this`).
module.exports = {
    async getUltimoCierreAutomaticoReciente(hoursWindow = 48) {
        try {
            const query = `
                SELECT 
                    id_caja, 
                    fecha_apertura, 
                    hora_apertura, 
                    hora_cierre, 
                    monto_actual,
                    monto_final,
                    (fecha_apertura < timezone($1, hora_cierre AT TIME ZONE 'UTC')::date) AS es_dia_previo
                FROM caja
                WHERE estado = 'CERRADA'
                  AND id_usuario_cierre IS NULL
                  AND hora_cierre IS NOT NULL
                  AND timezone($1, hora_cierre AT TIME ZONE 'UTC') >= timezone($1, now()) - make_interval(hours => $2::int)
                ORDER BY hora_cierre DESC
                LIMIT 1
            `;
            const { rows } = await pool.query(query, [BUSINESS_TZ, Number(hoursWindow) || 48]);
            if (rows.length === 0) return null;
            const r = rows[0];
            return {
                idCaja: r.id_caja,
                fechaApertura: r.fecha_apertura,
                horaApertura: r.hora_apertura,
                horaCierre: r.hora_cierre,
                montoActual: r.monto_actual,
                montoFinal: r.monto_final,
                esDiaPrevio: Boolean(r.es_dia_previo),
            };
        } catch (err) {
            console.error("Error consultando último cierre automático: ", err.message);
            throw err;
        }
    },

    // Caja ABIERTA (cualquier fecha). Útil para cerrar una caja vieja que quedó abierta.
    // Solo lectura: el efectivo se calcula con calcularEfectivoEnCaja y no se escribe en la BD.
    async getCajaAbierta() {
        try {
            const query = `
                SELECT c.*
                FROM caja c 
                WHERE c.estado = 'ABIERTA' 
                ORDER BY c.fecha_apertura DESC, c.hora_apertura DESC
                LIMIT 1
            `;
            const { rows } = await pool.query(query);
            
            if (rows.length === 0) return null;
            
            const r = rows[0];
            const calculo = await this.calcularEfectivoEnCaja(r.id_caja);
            const montoCalculado = calculo ? calculo.efectivoEnCaja : Number(r.monto_inicial || 0);

            return new Caja(r.id_caja, r.fecha_apertura, r.hora_apertura, r.monto_inicial, montoCalculado, r.estado, r.id_usuario_apertura);
        } catch (err) {
            console.error("Error consultando caja: ", err.message);
            throw err;
        }
    },

    // Caja ABIERTA de HOY (solo lectura).
    async getCajaDelDia() {
        try {
            const query = `
                SELECT c.*
                FROM caja c
                WHERE c.estado = 'ABIERTA'
                  AND c.fecha_apertura = timezone($1, now())::date
                ORDER BY c.hora_apertura DESC
                LIMIT 1
            `;
            const { rows } = await pool.query(query, [BUSINESS_TZ]);

            if (rows.length === 0) return null;

            const r = rows[0];
            const calculo = await this.calcularEfectivoEnCaja(r.id_caja);
            const montoCalculado = calculo ? calculo.efectivoEnCaja : Number(r.monto_inicial || 0);

            return new Caja(
                r.id_caja,
                r.fecha_apertura,
                r.hora_apertura,
                r.monto_inicial,
                montoCalculado,
                r.estado,
                r.id_usuario_apertura
            );
        } catch (err) {
            console.error("Error consultando caja del día: ", err.message);
            throw err;
        }
    },

    async getCajaPorFecha(fecha) {
        try {
            const query = `
                SELECT c.*,
                    COALESCE(ua.nombre_completo, ua.username) as usuario_apertura_nombre,
                    COALESCE(uc.nombre_completo, uc.username) as usuario_cierre_nombre
                FROM caja c
                LEFT JOIN usuarios ua ON c.id_usuario_apertura = ua.id_usuario
                LEFT JOIN usuarios uc ON c.id_usuario_cierre = uc.id_usuario
                WHERE c.fecha_apertura = $1::date
                ORDER BY c.hora_apertura DESC
                LIMIT 1
            `;
            const { rows } = await pool.query(query, [fecha]);
            if (rows.length === 0) return null;
            const r = rows[0];

            let montoCalculado = Number(r.monto_actual ?? 0);
            if (r.estado === 'ABIERTA') {
                const calculo = await this.calcularEfectivoEnCaja(r.id_caja);
                montoCalculado = calculo ? calculo.efectivoEnCaja : Number(r.monto_inicial || 0);
            }

            const cierreAutomatico =
                r.estado === 'CERRADA' && (r.id_usuario_cierre === null || r.id_usuario_cierre === undefined);

            const montoFinal = cierreAutomatico
                ? null
                : (r.monto_final !== null && r.monto_final !== undefined ? Number(r.monto_final) : null);
            const diferencia = cierreAutomatico
                ? null
                : (montoFinal !== null ? (montoFinal - montoCalculado) : 0);
            const usuarioCierreNombre = cierreAutomatico
                ? 'Sistema'
                : (r.usuario_cierre_nombre || null);

            return new Caja(
                r.id_caja,
                r.fecha_apertura,
                r.hora_apertura,
                r.monto_inicial,
                montoCalculado,
                r.estado,
                r.id_usuario_apertura,
                montoFinal,
                r.hora_cierre,
                r.id_usuario_cierre,
                diferencia,
                r.usuario_apertura_nombre,
                usuarioCierreNombre,
                cierreAutomatico
            );
        } catch (err) {
            console.error("Error consultando caja por fecha: ", err.message);
            throw err;
        }
    },

    async getHistorialCortes({ limit = 60, fecha } = {}) {
        try {
            const lim = Number.isFinite(Number(limit)) ? Number(limit) : 60;
            let query = `
                SELECT 
                    c.id_caja,
                    c.fecha_apertura,
                    c.hora_apertura,
                    c.hora_cierre,
                    c.monto_inicial,
                    CASE
                        WHEN c.estado = 'CERRADA' AND c.id_usuario_cierre IS NULL THEN NULL
                        ELSE c.monto_final
                    END as monto_final,
                    c.monto_actual,
                    CASE 
                        WHEN c.estado = 'CERRADA' AND c.id_usuario_cierre IS NULL THEN NULL
                        WHEN c.monto_final IS NOT NULL THEN (c.monto_final - c.monto_actual)
                        ELSE 0
                    END as diferencia,
                    (c.estado = 'CERRADA' AND c.id_usuario_cierre IS NULL) as cierre_automatico,
                    c.estado,
                    c.id_usuario_apertura,
                    COALESCE(ua.nombre_completo, ua.username, 'No especificado') as usuario_apertura_nombre,
                    c.id_usuario_cierre,
                    CASE 
                        WHEN c.id_usuario_cierre IS NOT NULL THEN COALESCE(uc.nombre_completo, uc.username)
                        WHEN c.estado = 'CERRADA' THEN 'Sistema'
                        ELSE NULL
                    END as usuario_cierre_nombre,
                    COALESCE((
                        SELECT SUM(v.total)
                        FROM ventas v
                        WHERE v.fecha_venta >= c.hora_apertura 
                          AND (c.hora_cierre IS NULL OR v.fecha_venta <= c.hora_cierre)
                          AND v.metodo_pago = 'Efectivo'
                          AND ${sqlVentaVigente('v')}
                    ), 0) as ventas_efectivo,
                    COALESCE((
                        SELECT SUM(m.monto)
                        FROM movimientos_caja m
                        WHERE m.id_caja = c.id_caja
                          AND m.metodo_pago = 'Efectivo'
                          AND m.tipo_movimiento = 'ENTRADA'
                    ), 0) as prestamos_efectivo,
                    COALESCE((
                        SELECT SUM(m.monto)
                        FROM movimientos_caja m
                        WHERE m.id_caja = c.id_caja
                          AND m.metodo_pago = 'Efectivo'
                          AND ${sqlDevolucionPrestamo('m')}
                    ), 0) as prestamos_devueltos_efectivo,
                    COALESCE((
                        SELECT SUM(m.monto)
                        FROM movimientos_caja m
                        WHERE m.id_caja = c.id_caja
                          AND m.metodo_pago = 'Efectivo'
                          AND ${sqlGastoOperativo('m')}
                    ), 0) as gastos_efectivo,
                    COALESCE((
                        SELECT SUM(v.total)
                        FROM ventas v
                        WHERE v.fecha_venta >= c.hora_apertura 
                          AND (c.hora_cierre IS NULL OR v.fecha_venta <= c.hora_cierre)
                          AND ${sqlVentaVigente('v')}
                    ), 0) as total_ventas,
                    COALESCE((
                        SELECT SUM(m.monto)
                        FROM movimientos_caja m
                        WHERE m.id_caja = c.id_caja
                          AND ${sqlGastoOperativo('m')}
                    ), 0) as total_gastos,
                    COALESCE((
                        SELECT SUM(m.monto)
                        FROM movimientos_caja m
                        WHERE m.id_caja = c.id_caja
                          AND m.metodo_pago = 'Efectivo'
                          AND m.tipo_movimiento = 'DEVOLUCION'
                    ), 0) as devoluciones_efectivo,
                    COALESCE((
                        SELECT SUM(m.monto)
                        FROM movimientos_caja m
                        WHERE m.id_caja = c.id_caja
                          AND m.tipo_movimiento = 'DEVOLUCION'
                    ), 0) as total_devoluciones
                FROM caja c
                LEFT JOIN usuarios ua ON c.id_usuario_apertura = ua.id_usuario
                LEFT JOIN usuarios uc ON c.id_usuario_cierre = uc.id_usuario
            `;
            const params = [lim];

            if (fecha) {
                query += ` WHERE c.fecha_apertura = $2::date `;
                params.push(fecha);
            }

            query += ` ORDER BY c.id_caja DESC LIMIT $1; `;

            const { rows } = await pool.query(query, params);

            // La columna monto_actual de una caja abierta puede estar desfasada: se reemplaza por el cálculo vigente.
            // Además, normalizamos en JS el indicador y los campos nulos de cierre automático.
            for (const row of rows) {
                if (row.estado === 'ABIERTA') {
                    const calculo = await this.calcularEfectivoEnCaja(row.id_caja);
                    if (calculo) row.monto_actual = calculo.efectivoEnCaja;
                }
                const esAuto = row.estado === 'CERRADA' && (row.id_usuario_cierre === null || row.id_usuario_cierre === undefined);
                row.cierre_automatico = Boolean(row.cierre_automatico ?? esAuto);
                if (row.cierre_automatico) {
                    row.monto_final = null;
                    row.diferencia = null;
                    row.usuario_cierre_nombre = 'Sistema';
                }
            }
            return rows;
        } catch (err) {
            console.error("Error obteniendo historial de cortes de caja: ", err.message);
            throw err;
        }
    },

    async getFechasCaja(limit = 60) {
        try {
            const lim = Number.isFinite(Number(limit)) ? Number(limit) : 60;
            const query = `
                SELECT DISTINCT fecha_apertura
                FROM caja
                ORDER BY fecha_apertura DESC
                LIMIT $1
            `;
            const { rows } = await pool.query(query, [lim]);
            return rows.map((r) => r.fecha_apertura);
        } catch (err) {
            console.error("Error obteniendo fechas de caja: ", err.message);
            throw err;
        }
    },
};
