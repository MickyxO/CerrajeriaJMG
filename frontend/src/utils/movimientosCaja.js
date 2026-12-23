// Clasificación única de movimientos de caja (usada por Caja e Inicio).
// Garantiza que etiqueta, signo, icono y colores salgan siempre de la misma regla.
export function tipoMovimientoCaja(m) {
  const tipo = m?.tipo;
  const origen = m?.origen;
  const concepto = String(m?.concepto || "");
  const conceptoLower = concepto.toLowerCase();
  const isEntrada = tipo === "ENTRADA";
  const esAnulado = concepto.includes("[ANULAD") || Number(m?.monto ?? 0) === 0;

  if (tipo === "DEVOLUCION") {
    return {
      clave: "DEV_VENTA",
      etiqueta: "DEV. VENTA",
      signo: "-",
      icono: "↩",
      badgeClass: "border border-blue-200 bg-blue-100 text-blue-900",
      montoClass: "text-blue-700",
      conceptoPorDefecto: "Devolución de venta",
      esAnulado,
    };
  }

  if (isEntrada) {
    const isVenta = origen === "VENTA" || (!origen && !conceptoLower.includes("préstamo"));
    if (isVenta) {
      return {
        clave: "VENTA",
        etiqueta: "VENTA",
        signo: "+",
        icono: "↓",
        badgeClass: "border border-emerald-200 bg-emerald-100/90 text-emerald-900",
        montoClass: "text-emerald-700",
        conceptoPorDefecto: "Venta en mostrador",
        esAnulado,
      };
    }
    return {
      clave: "PRESTAMO_CAMBIO",
      etiqueta: "PRÉSTAMO CAMBIO",
      signo: "+",
      icono: "🪙",
      badgeClass: "border border-indigo-200 bg-indigo-100 text-indigo-900",
      montoClass: "text-indigo-700",
      conceptoPorDefecto: "Préstamo de cambio",
      esAnulado,
    };
  }

  if (conceptoLower.includes("devolución préstamo")) {
    return {
      clave: "DEV_CAMBIO",
      etiqueta: "DEV. CAMBIO",
      signo: "-",
      icono: "🤝",
      badgeClass: "border border-amber-200 bg-amber-100 text-amber-900",
      montoClass: "text-amber-700",
      conceptoPorDefecto: "Devolución préstamo cambio",
      esAnulado,
    };
  }

  return {
    clave: "GASTO",
    etiqueta: "GASTO",
    signo: "-",
    icono: "↑",
    badgeClass: "border border-rose-200 bg-rose-100/90 text-rose-900",
    montoClass: "text-rose-700",
    conceptoPorDefecto: "Salida de caja",
    esAnulado,
  };
}
