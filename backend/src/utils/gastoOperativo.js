// Regla única de "gasto operativo" (usada por caja y reportes).
// Un gasto es una SALIDA de caja que no está anulada y que no es la devolución de un préstamo de cambio:
// regresar un préstamo saca efectivo, pero no es un gasto del negocio.
//
// `alias`: alias de la tabla movimientos_caja en la consulta.
function sqlDevolucionPrestamo(alias = "m") {
    return `(COALESCE(${alias}.tipo_movimiento, 'SALIDA') = 'SALIDA' AND COALESCE(${alias}.concepto, '') ILIKE '%devolución préstamo%')`;
}

function sqlGastoOperativo(alias = "m") {
    return `(COALESCE(${alias}.tipo_movimiento, 'SALIDA') = 'SALIDA'
        AND COALESCE(${alias}.concepto, '') NOT ILIKE '%devolución préstamo%'
        AND COALESCE(${alias}.concepto, '') NOT LIKE '%[ANULADO]%')`;
}

module.exports = { sqlDevolucionPrestamo, sqlGastoOperativo };
