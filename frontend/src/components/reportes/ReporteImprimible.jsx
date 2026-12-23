import { createPortal } from "react-dom";
import { formatFechaHoraMedia, formatMoney } from "../../utils/formato";
import { CONCEPTOS_COMPARACION, nombreMes, textoPeriodoComparado } from "../../utils/reportes";

function Tabla({ titulo, columnas, filas, vacio }) {
  return (
    <section>
      <h2>{titulo}</h2>
      {filas.length === 0 ? (
        <p>{vacio}</p>
      ) : (
        <table>
          <thead>
            <tr>
              {columnas.map((c, i) => (
                <th key={c} className={i > 0 ? "num" : undefined}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => (
              <tr key={fila.id}>
                {fila.celdas.map((celda, i) => (
                  <td key={columnas[i]} className={i > 0 ? "num" : undefined}>{celda}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

// Versión en hoja carta del reporte: solo texto y tablas en negro. Estilos en index.css (#printable-reporte).
export default function ReporteImprimible({
  periodo,
  resumen,
  gananciaEstimada,
  metodos,
  vendedores,
  tendencia,
  masVendidos,
  comparacion,
  formatearFecha,
}) {
  const { totalVentas, totalTickets, ticketPromedio, totalDevoluciones, totalGastos, ventasMenosGastos, gananciaNeta } = resumen;
  const hayDevoluciones = tendencia.some((d) => Number(d.devoluciones) > 0);
  const columnasDia = ["Fecha", "Ventas", ...(hayDevoluciones ? ["Devoluciones"] : []), "Gastos", "Ventas menos gastos", "Tickets"];

  const filasResumen = [
    ["Ventas", formatMoney(totalVentas)],
    ["Tickets", Number(totalTickets || 0)],
    ["Venta promedio por ticket", formatMoney(ticketPromedio)],
    ...(Number(totalDevoluciones) > 0 ? [["Devoluciones", formatMoney(totalDevoluciones)]] : []),
    ["Gastos de caja", formatMoney(totalGastos)],
    ["Ventas menos gastos", formatMoney(ventasMenosGastos ?? gananciaNeta)],
    ...(gananciaEstimada ? [["Ganancia estimada", gananciaEstimada]] : []),
  ];

  return createPortal(
    <div id="printable-reporte" aria-hidden="true">
      <header>
        <h1>Cerrajería JMG</h1>
        <p>
          <strong>Reporte de ventas: {periodo}</strong>
        </p>
        <p>Impreso el {formatFechaHoraMedia(new Date())}</p>
      </header>

      <Tabla
        titulo="Resumen"
        columnas={["Concepto", "Total"]}
        filas={filasResumen.map((celdas) => ({ id: celdas[0], celdas }))}
      />
      <Tabla
        titulo="Formas de pago"
        columnas={["Forma de pago", "Tickets", "Total", "%"]}
        filas={metodos.map((m) => ({
          id: m.metodo,
          celdas: [m.metodo, m.tickets, formatMoney(m.total), `${Number(m.porcentaje || 0).toFixed(1)} %`],
        }))}
        vacio="Sin ventas en este periodo."
      />
      <Tabla
        titulo="Ventas por vendedor"
        columnas={["Vendedor", "Tickets", "Total", "%"]}
        filas={vendedores.map((v) => ({
          id: v.idUsuario ?? v.nombre,
          celdas: [v.nombre, v.tickets, formatMoney(v.total), `${Number(v.porcentaje || 0).toFixed(1)} %`],
        }))}
        vacio="Sin ventas en este periodo."
      />
      <Tabla
        titulo="Productos más vendidos"
        columnas={["Producto", "Piezas", "Ventas sin IVA", "Existencias"]}
        filas={masVendidos.map((p) => ({
          id: p.IdItem,
          celdas: [p.Nombre, p.Unidades, formatMoney(p.Ingresos), p.StockActual],
        }))}
        vacio="Sin productos vendidos en este periodo."
      />
      {comparacion && (
        <Tabla
          titulo={`Comparación de meses (${textoPeriodoComparado(comparacion).toLowerCase()})`}
          columnas={["Concepto", nombreMes(comparacion.mesA.mes), nombreMes(comparacion.mesB.mes)]}
          filas={CONCEPTOS_COMPARACION.map((c) => ({
            id: c.clave,
            celdas: [
              c.nombre,
              c.dinero ? formatMoney(comparacion.mesA[c.clave]) : comparacion.mesA[c.clave],
              c.dinero ? formatMoney(comparacion.mesB[c.clave]) : comparacion.mesB[c.clave],
            ],
          }))}
        />
      )}
      <Tabla
        titulo="Ventas por día"
        columnas={columnasDia}
        filas={tendencia.map((d) => ({
          id: d.fecha,
          celdas: [
            formatearFecha(d.fecha),
            formatMoney(d.ventas),
            ...(hayDevoluciones ? [formatMoney(d.devoluciones)] : []),
            formatMoney(d.gastos),
            formatMoney(d.ventasMenosGastos),
            d.tickets,
          ],
        }))}
        vacio="Sin movimientos en este periodo."
      />
    </div>,
    document.body
  );
}
