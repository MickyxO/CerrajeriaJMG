const pool = require("../../config/db");
const { sqlVentaVigente } = require("../../utils/ventaVigente");

// Fórmula única del efectivo en caja.
// Métodos que se mezclan en el prototipo de CajaService (conservan `this`).
module.exports = {
    // ÚNICA fórmula del efectivo en caja (la usan getCajaAbierta, getCajaDelDia, getCajaPorFecha,
    // el cierre, el historial y el resumen financiero):
    //   monto_inicial + ventas en Efectivo vigentes del periodo de la caja
    //   + ENTRADAS en efectivo - SALIDAS en efectivo - DEVOLUCIONES en efectivo.
    // Periodo de la caja: desde hora_apertura hasta hora_cierre (o sin límite si sigue abierta);
    // los movimientos se toman por id_caja. Solo lee, nunca escribe.
    async calcularEfectivoEnCaja(idCaja, db = pool) {
        const query = `
            SELECT
                c.monto_inicial,
                COALESCE((
                    SELECT SUM(v.total)
                    FROM ventas v
                    WHERE v.fecha_venta >= c.hora_apertura
                      AND (c.hora_cierre IS NULL OR v.fecha_venta <= c.hora_cierre)
                      AND v.metodo_pago = 'Efectivo'
                      AND ${sqlVentaVigente('v')}
                ), 0) AS ventas_efectivo,
                COALESCE((
                    SELECT SUM(m.monto) FROM movimientos_caja m
                    WHERE m.id_caja = c.id_caja AND m.metodo_pago = 'Efectivo' AND m.tipo_movimiento = 'ENTRADA'
                ), 0) AS entradas_efectivo,
                COALESCE((
                    SELECT SUM(m.monto) FROM movimientos_caja m
                    WHERE m.id_caja = c.id_caja AND m.metodo_pago = 'Efectivo' AND COALESCE(m.tipo_movimiento, 'SALIDA') = 'SALIDA'
                ), 0) AS salidas_efectivo,
                COALESCE((
                    SELECT SUM(m.monto) FROM movimientos_caja m
                    WHERE m.id_caja = c.id_caja AND m.metodo_pago = 'Efectivo' AND m.tipo_movimiento = 'DEVOLUCION'
                ), 0) AS devoluciones_efectivo
            FROM caja c
            WHERE c.id_caja = $1
        `;
        const { rows } = await db.query(query, [idCaja]);
        if (!rows || rows.length === 0) return null;

        const r = rows[0];
        const montoInicial = Number(r.monto_inicial || 0);
        const ventasEfectivo = Number(r.ventas_efectivo || 0);
        const entradasEfectivo = Number(r.entradas_efectivo || 0);
        const salidasEfectivo = Number(r.salidas_efectivo || 0);
        const devolucionesEfectivo = Number(r.devoluciones_efectivo || 0);

        return {
            montoInicial,
            ventasEfectivo,
            entradasEfectivo,
            salidasEfectivo,
            devolucionesEfectivo,
            efectivoEnCaja: montoInicial + ventasEfectivo + entradasEfectivo - salidasEfectivo - devolucionesEfectivo,
        };
    },
};
