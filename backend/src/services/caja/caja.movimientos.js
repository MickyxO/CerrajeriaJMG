const pool = require("../../config/db");
const { MovimientoCaja } = require("../../models/caja/caja.model.js");
const { sqlVentaVigente } = require("../../utils/ventaVigente");
const { BUSINESS_TZ } = require("./caja.comun");

// Movimientos del día (ventas + movimientos de caja).
// Métodos que se mezclan en el prototipo de CajaService (conservan `this`).
module.exports = {
    // Helper para mapear Movimientos
    _mapMovimientoToModel(row) {
        return new MovimientoCaja(
            row.id_movimiento,
            row.id_caja,
            row.monto,
            row.metodo_pago,
            row.concepto,
            row.fecha_hora,
            row.id_usuario,
            row.tipo_movimiento
        );
    },

async getMovimientosDelDia(fecha = null) {
        try {
            // Usamos UNION ALL para combinar Ventas (Entradas) y Movimientos (Salidas)
            // Normalizamos los nombres de las columnas (ej: total ahora se llama monto)
            // para que coincidan en el resultado final.
            // Nota: timestamps se guardan como TIMESTAMP (sin TZ) en UTC.
            // Para filtrar por día, convertimos a la TZ del negocio.
            const filtroFechaVentas = fecha
                ? "DATE(timezone($2, v.fecha_venta AT TIME ZONE 'UTC')) = $1::date"
                : "DATE(timezone($1, v.fecha_venta AT TIME ZONE 'UTC')) = timezone($1, now())::date";
            const filtroFechaMovs = fecha
                ? "DATE(timezone($2, m.fecha_hora AT TIME ZONE 'UTC')) = $1::date"
                : "DATE(timezone($1, m.fecha_hora AT TIME ZONE 'UTC')) = timezone($1, now())::date";

            const query = `
                SELECT * FROM (
                    (
                        SELECT 
                            v.id_venta as id_referencia,
                            v.total as monto,
                            v.metodo_pago,
                            v.notas as concepto, 
                            v.fecha_venta as fecha_hora,
                            'ENTRADA' as tipo_movimiento,
                            'VENTA' as origen,
                            u.nombre_completo,
                            COALESCE(
                                json_agg(
                                    json_build_object(
                                        'nombre_producto', i.nombre,
                                        'cantidad', dv.cantidad,
                                        'precio_unitario', dv.precio_unitario,
                                        'subtotal', dv.subtotal
                                    )
                                ) FILTER (WHERE dv.id_detalle IS NOT NULL),
                                '[]'::json
                            ) as items
                        FROM ventas v
                        INNER JOIN usuarios u ON v.id_usuario = u.id_usuario
                        LEFT JOIN detalle_ventas dv ON v.id_venta = dv.id_venta
                        LEFT JOIN items i ON dv.id_item = i.id_item
                        WHERE ${filtroFechaVentas} AND ${sqlVentaVigente('v')}
                        GROUP BY v.id_venta, u.nombre_completo
                    )
                    UNION ALL
                    (
                        SELECT 
                            m.id_movimiento as id_referencia,
                            m.monto,
                            m.metodo_pago,
                            m.concepto,
                            m.fecha_hora,
                            m.tipo_movimiento,
                            'MOVIMIENTO_CAJA' as origen,
                            u.nombre_completo,
                            '[]'::json as items
                        FROM movimientos_caja m
                        INNER JOIN usuarios u ON m.id_usuario = u.id_usuario
                        WHERE ${filtroFechaMovs}
                    )
                ) t
                ORDER BY t.fecha_hora ASC
            `;

            const params = fecha ? [fecha, BUSINESS_TZ] : [BUSINESS_TZ];
            const { rows } = await pool.query(query, params);
            
            // Retornamos un objeto estandarizado para que el Frontend no batalle
            return rows.map(row => ({
                id: row.id_referencia,         // Puede ser ID de venta o de movimiento
                monto: parseFloat(row.monto),  // Aseguramos que sea número
                metodoPago: row.metodo_pago,
                concepto: row.concepto,
                fechaHora: row.fecha_hora,
                tipo: row.tipo_movimiento,     // 'ENTRADA' o 'SALIDA'
                origen: row.origen,            // 'VENTA' o 'MOVIMIENTO_CAJA'
                usuario: row.nombre_completo,
                items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items ?? [])
            }));

        } catch (err) {
            console.error("Error obteniendo movimientos del día: ", err.message);
            throw err;
        }
    },
};
