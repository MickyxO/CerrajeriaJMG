const pool = require("../../config/db");
const { sqlVentaVigente } = require("../../utils/ventaVigente");
const { sqlGastoOperativo } = require("../../utils/gastoOperativo");
const { BUSINESS_TZ } = require("./caja.comun");

// Resumen financiero del día.
// Métodos que se mezclan en el prototipo de CajaService (conservan `this`).
module.exports = {
    // --- C. REPORTE DE CIERRE (Totales por método) ---
    async getResumenFinancieroDia(fecha = null) {
    try {

        // Importante: después de cerrar caja, ya no existe una caja 'ABIERTA'.
        // Para el resumen del día, tomamos la caja correspondiente a la fecha de hoy
        // (sea ABIERTA o CERRADA).
        const cajaHoyQuery = fecha
            ? `
                SELECT id_caja, monto_inicial
                FROM caja
                WHERE fecha_apertura = $1::date
                ORDER BY hora_apertura DESC
                LIMIT 1
              `
            : `
                SELECT id_caja, monto_inicial
                FROM caja
                WHERE fecha_apertura = timezone($1, now())::date
                ORDER BY hora_apertura DESC
                LIMIT 1
              `;

        const resCajaHoy = fecha ? await pool.query(cajaHoyQuery, [fecha]) : await pool.query(cajaHoyQuery, [BUSINESS_TZ]);
        const monto_inicial = resCajaHoy.rows.length > 0 ? Number(resCajaHoy.rows[0].monto_inicial) : 0;
        const idCajaDia = resCajaHoy.rows.length > 0 ? resCajaHoy.rows[0].id_caja : null;

        const vigente = sqlVentaVigente('v');
        const gastoOperativo = sqlGastoOperativo("m");

        // 1. VENTAS POR METODO (Para gráficas o desglose). Solo ventas vigentes para su día.
        const ventasQuery = fecha
            ? `
                SELECT v.metodo_pago, SUM(v.total) as total_ventas
                FROM ventas v
                WHERE DATE(timezone($2, v.fecha_venta AT TIME ZONE 'UTC')) = $1::date
                  AND ${vigente}
                GROUP BY v.metodo_pago
              `
            : `
                SELECT v.metodo_pago, SUM(v.total) as total_ventas
                FROM ventas v
                WHERE DATE(timezone($1, v.fecha_venta AT TIME ZONE 'UTC')) = timezone($1, now())::date
                  AND ${vigente}
                GROUP BY v.metodo_pago
              `;
        
        // 2. GASTOS OPERATIVOS POR METODO (Excluye devoluciones de préstamo y anulados para no distorsionar gastos del taller).
        // Las devoluciones de ventas (tipo DEVOLUCION) no son gasto: se reportan aparte.
        const gastosQuery = fecha
            ? `
                SELECT m.metodo_pago, SUM(m.monto) as total_gastos
                FROM movimientos_caja m
                WHERE DATE(timezone($2, m.fecha_hora AT TIME ZONE 'UTC')) = $1::date
                  AND ${gastoOperativo}
                  AND COALESCE(m.monto, 0) > 0
                GROUP BY m.metodo_pago
              `
            : `
                SELECT m.metodo_pago, SUM(m.monto) as total_gastos
                FROM movimientos_caja m
                WHERE DATE(timezone($1, m.fecha_hora AT TIME ZONE 'UTC')) = timezone($1, now())::date
                  AND ${gastoOperativo}
                  AND COALESCE(m.monto, 0) > 0
                GROUP BY m.metodo_pago
              `;

        // 3. Totales del día (Ventas vigentes y Gastos Operativos Reales)
        const ventasTotalQuery = fecha
            ? `
                SELECT COALESCE(SUM(v.total), 0) as total_ventas
                FROM ventas v
                WHERE DATE(timezone($2, v.fecha_venta AT TIME ZONE 'UTC')) = $1::date
                  AND ${vigente}
              `
            : `
                SELECT COALESCE(SUM(v.total), 0) as total_ventas
                FROM ventas v
                WHERE DATE(timezone($1, v.fecha_venta AT TIME ZONE 'UTC')) = timezone($1, now())::date
                  AND ${vigente}
              `;

        const gastosTotalQuery = fecha
            ? `
                SELECT COALESCE(SUM(m.monto), 0) as total_gastos
                FROM movimientos_caja m
                WHERE DATE(timezone($2, m.fecha_hora AT TIME ZONE 'UTC')) = $1::date
                  AND ${gastoOperativo}
                  AND COALESCE(m.monto, 0) > 0
              `
            : `
                SELECT COALESCE(SUM(m.monto), 0) as total_gastos
                FROM movimientos_caja m
                WHERE DATE(timezone($1, m.fecha_hora AT TIME ZONE 'UTC')) = timezone($1, now())::date
                  AND ${gastoOperativo}
                  AND COALESCE(m.monto, 0) > 0
              `;

        // 3.b Desglose de devoluciones del día por método de pago
        const devolucionesDesgloseQuery = fecha
            ? `
                SELECT m.metodo_pago, SUM(m.monto) as total_devoluciones
                FROM movimientos_caja m
                WHERE DATE(timezone($2, m.fecha_hora AT TIME ZONE 'UTC')) = $1::date
                  AND m.tipo_movimiento = 'DEVOLUCION'
                  AND COALESCE(m.monto, 0) > 0
                GROUP BY m.metodo_pago
              `
            : `
                SELECT m.metodo_pago, SUM(m.monto) as total_devoluciones
                FROM movimientos_caja m
                WHERE DATE(timezone($1, m.fecha_hora AT TIME ZONE 'UTC')) = timezone($1, now())::date
                  AND m.tipo_movimiento = 'DEVOLUCION'
                  AND COALESCE(m.monto, 0) > 0
                GROUP BY m.metodo_pago
              `;

        // 4. Entradas, salidas y devoluciones de efectivo registradas en el día (informativo; el efectivo en caja
        // se obtiene de calcularEfectivoEnCaja). Las devoluciones de ventas se suman en todas las formas de pago.
        const movimientosEfectivoQuery = fecha
            ? `
                SELECT
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'ENTRADA' AND metodo_pago = 'Efectivo' THEN monto ELSE 0 END), 0) as entradas_efectivo,
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'SALIDA' AND metodo_pago = 'Efectivo' THEN monto ELSE 0 END), 0) as salidas_efectivo,
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'DEVOLUCION' AND metodo_pago = 'Efectivo' THEN monto ELSE 0 END), 0) as devoluciones_efectivo,
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'DEVOLUCION' THEN monto ELSE 0 END), 0) as total_devoluciones
                FROM movimientos_caja
                WHERE DATE(timezone($2, fecha_hora AT TIME ZONE 'UTC')) = $1::date
              `
            : `
                SELECT
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'ENTRADA' AND metodo_pago = 'Efectivo' THEN monto ELSE 0 END), 0) as entradas_efectivo,
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'SALIDA' AND metodo_pago = 'Efectivo' THEN monto ELSE 0 END), 0) as salidas_efectivo,
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'DEVOLUCION' AND metodo_pago = 'Efectivo' THEN monto ELSE 0 END), 0) as devoluciones_efectivo,
                    COALESCE(SUM(CASE WHEN tipo_movimiento = 'DEVOLUCION' THEN monto ELSE 0 END), 0) as total_devoluciones
                FROM movimientos_caja
                WHERE DATE(timezone($1, fecha_hora AT TIME ZONE 'UTC')) = timezone($1, now())::date
              `;

        // Ejecutamos consultas en paralelo
        const params = fecha ? [fecha, BUSINESS_TZ] : [BUSINESS_TZ];
        const [resVentas, resGastos, resVentasTotal, resGastosTotal, resMovEfectivo, resDevolucionesDesglose, calculoEfectivo] = await Promise.all([
            pool.query(ventasQuery, params),
            pool.query(gastosQuery, params),
            pool.query(ventasTotalQuery, params),
            pool.query(gastosTotalQuery, params),
            pool.query(movimientosEfectivoQuery, params),
            pool.query(devolucionesDesgloseQuery, params),
            idCajaDia !== null ? this.calcularEfectivoEnCaja(idCajaDia) : Promise.resolve(null)
        ]);

        const totalVentas = Number(resVentasTotal.rows[0]?.total_ventas ?? 0);
        const totalGastos = Number(resGastosTotal.rows[0]?.total_gastos ?? 0);
        const totalDevoluciones = Number(resMovEfectivo.rows[0]?.total_devoluciones ?? 0);
        // Ventas netas = ventas vigentes del día - devoluciones registradas ese día (todas las formas de pago)
        const ventasNetas = totalVentas - totalDevoluciones;
        const gananciaNeta = ventasNetas - totalGastos;
        const balanceNeto = monto_inicial + ventasNetas - totalGastos;

        const ventaEfectivoRow = resVentas.rows.find(r => r.metodo_pago === 'Efectivo');
        const gastoEfectivoRow = resGastos.rows.find(r => r.metodo_pago === 'Efectivo');
        const ventasEfectivo = Number(ventaEfectivoRow?.total_ventas ?? 0);
        const gastosEfectivo = Number(gastoEfectivoRow?.total_gastos ?? 0);

        const entradasEfectivo = Number(resMovEfectivo.rows[0]?.entradas_efectivo ?? 0);
        const salidasEfectivo = Number(resMovEfectivo.rows[0]?.salidas_efectivo ?? 0);
        const devolucionesEfectivo = Number(resMovEfectivo.rows[0]?.devoluciones_efectivo ?? 0);

        // Misma fórmula que getCajaAbierta/cierre. Si no existe caja ese día, no hay efectivo que reportar.
        const efectivoEnCaja = calculoEfectivo ? calculoEfectivo.efectivoEnCaja : 0;

        // Estructuramos la respuesta
        return {
            monto_inicial: monto_inicial,
            total_ventas: totalVentas,
            total_devoluciones: totalDevoluciones,
            ventas_netas: ventasNetas,
            total_gastos: totalGastos,
            ganancia_neta: gananciaNeta,
            ventas_efectivo: ventasEfectivo,
            gastos_efectivo: gastosEfectivo,
            entradas_efectivo: entradasEfectivo,
            salidas_efectivo: salidasEfectivo,
            devoluciones_efectivo: devolucionesEfectivo,
            efectivo_en_caja: efectivoEnCaja,
            ventas_desglose: resVentas.rows, 
            gastos_desglose: resGastos.rows,
            devoluciones_desglose: (resDevolucionesDesglose.rows || []).map((r) => ({
                metodo_pago: r.metodo_pago,
                total_devoluciones: Number(r.total_devoluciones || 0),
            })),
            ganancia_dia: balanceNeto // Mantenido para retrocompatibilidad
        };

    } catch (err) {
        console.error("Error obteniendo resumen financiero: ", err.message);
        throw err;
    }
},
};
