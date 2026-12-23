const SIGNO_MENOS = "−";

/**
 * Devuelve etiqueta, cantidad con signo y clases Tailwind para un movimiento de inventario
 * desde una sola fuente de verdad.
 */
export function describirMovimientoInventario(movimiento) {
  const tipoRaw = String(movimiento?.tipo_movimiento ?? "").trim();
  const tipo = tipoRaw.toUpperCase();
  const rawCantidad = Number(movimiento?.cantidad ?? 0);
  const cantidad = Number.isFinite(rawCantidad) ? rawCantidad : 0;
  const absCantidad = Math.abs(cantidad);

  if (tipo === "VENTA") {
    return {
      etiqueta: "Venta",
      cantidadTexto: absCantidad > 0 ? `${SIGNO_MENOS}${absCantidad}` : "0",
      claseCantidad: absCantidad > 0 ? "text-rose-700" : "text-slate-500",
      claseEtiqueta: "bg-blue-100 text-blue-900",
    };
  }

  if (tipo === "VENTA_COMBO") {
    return {
      etiqueta: "Venta en combo",
      cantidadTexto: absCantidad > 0 ? `${SIGNO_MENOS}${absCantidad}` : "0",
      claseCantidad: absCantidad > 0 ? "text-rose-700" : "text-slate-500",
      claseEtiqueta: "bg-blue-100 text-blue-900",
    };
  }

  if (tipo === "SALIDA") {
    return {
      etiqueta: "Usado en servicio",
      cantidadTexto: absCantidad > 0 ? `${SIGNO_MENOS}${absCantidad}` : "0",
      claseCantidad: absCantidad > 0 ? "text-rose-700" : "text-slate-500",
      claseEtiqueta: "bg-rose-100 text-rose-900",
    };
  }

  if (tipo === "DESPERDICIO") {
    return {
      etiqueta: "Desperdicio",
      cantidadTexto: absCantidad > 0 ? `${SIGNO_MENOS}${absCantidad}` : "0",
      claseCantidad: absCantidad > 0 ? "text-rose-700" : "text-slate-500",
      claseEtiqueta: "bg-rose-100 text-rose-900",
    };
  }

  if (tipo === "ENTRADA") {
    return {
      etiqueta: "Entrada",
      cantidadTexto: absCantidad > 0 ? `+${absCantidad}` : "0",
      claseCantidad: absCantidad > 0 ? "text-emerald-700" : "text-slate-500",
      claseEtiqueta: "bg-emerald-100 text-emerald-900",
    };
  }

  if (tipo === "ANULACION_VENTA") {
    return {
      etiqueta: "Venta anulada",
      cantidadTexto: absCantidad > 0 ? `+${absCantidad}` : "0",
      claseCantidad: absCantidad > 0 ? "text-emerald-700" : "text-slate-500",
      claseEtiqueta: "bg-emerald-100 text-emerald-900",
    };
  }

  if (tipo === "AJUSTE") {
    if (cantidad === 0) {
      return {
        etiqueta: "Conteo sin cambio",
        cantidadTexto: "0",
        claseCantidad: "text-slate-500",
        claseEtiqueta: "bg-slate-100 text-slate-600",
      };
    }
    if (cantidad > 0) {
      return {
        etiqueta: "Ajuste",
        cantidadTexto: `+${cantidad}`,
        claseCantidad: "text-emerald-700",
        claseEtiqueta: "bg-amber-100 text-amber-900",
      };
    }
    return {
      etiqueta: "Ajuste",
      cantidadTexto: `${SIGNO_MENOS}${absCantidad}`,
      claseCantidad: "text-rose-700",
      claseEtiqueta: "bg-amber-100 text-amber-900",
    };
  }

  return {
    etiqueta: tipoRaw || "Movimiento",
    cantidadTexto: String(absCantidad),
    claseCantidad: "text-slate-500",
    claseEtiqueta: "bg-slate-100 text-slate-600",
  };
}
