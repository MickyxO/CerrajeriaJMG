import { round2 } from "../../../utils/formato";

// Convierte el modal de venta exitosa del POS a las props de <TicketTermico />.
export function successModalATicketProps(m) {
  return {
    folio:
      typeof m.idVenta === "object"
        ? (m.idVenta?.idVenta ?? m.idVenta?.IdVenta ?? "")
        : m.idVenta,
    fecha: m.fecha,
    cliente: m.nombreCliente,
    lineas: (m.items ?? []).map((it) => ({
      cantidad: it.cantidad,
      nombre: it.nombre,
      codigoUbicacion: it.codigoUbicacion,
      nota: it.nota,
      subtotal: it.subtotal,
    })),
    ajuste: m.ajuste,
    sumaLineas: m.sumaLineas,
    motivoAjuste: m.motivoAjuste,
    subtotal: m.subtotal ?? m.total,
    iva: m.requiereFactura
      ? (m.iva || round2(m.total - (m.subtotal ?? m.total)))
      : null,
    total: m.total,
    metodoPago: m.metodoPago,
    mostrarRecibido: m.metodoPago === "Efectivo",
    montoRecibido: m.montoRecibido,
    cambio: m.cambio,
  };
}
