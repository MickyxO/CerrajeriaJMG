// Regla única de "venta vigente" (usada por caja y reportes).
//
// Una venta cuenta en las ventas de su día si:
//   - NO está anulada (estado = 'COMPLETADA'), o
//   - está anulada CON devolución (anulada_con_devolucion = TRUE): su corte de caja ya estaba cerrado
//     (o es de un día anterior) y la devolución se registró en la caja de hoy como movimiento DEVOLUCION.
// Las anuladas sin devolución (la venta pertenecía al periodo de la caja abierta) no cuentan, y tampoco
// las anuladas antiguas (legado: anulada_con_devolucion = FALSE), que se tratan como anuladas sin devolución.
//
// `alias`: alias de la tabla ventas en la consulta.
function sqlVentaVigente(alias = "v") {
    return `(
        ${alias}.estado = 'COMPLETADA'
        OR (${alias}.estado = 'ANULADA' AND ${alias}.anulada_con_devolucion = TRUE)
    )`;
}

module.exports = { sqlVentaVigente };
