import { formatoFechaAnulacion } from "./anulacion";
import { formatFechaHoraDetallada } from "./formato";
// Reglas y normalización de ventas compartidas entre Ventas, Detalle de venta y tickets.

// Equivalente al backend VentaService._isAnuladaVentaRow. Acepta PascalCase y snake_case.
export function esVentaAnulada(venta) {
  if (!venta) return false;
  const estado = String(venta.Estado ?? venta.estado ?? "").toUpperCase();
  if (estado === "ANULADA") return true;
  // Anulaciones nuevas: siempre traen fecha de anulación y conservan el total original.
  if (venta.FechaAnulacion ?? venta.fecha_anulacion) return true;
  // Legado: nota [ANULADA] o total en 0 (las anulaciones antiguas ponían los montos en 0).
  const notas = String(venta.Notas ?? venta.notas ?? "");
  return notas.includes("[ANULADA]") || Number(venta.Total ?? venta.total ?? 0) === 0;
}

function normalizarBase(row, { cliente, subtotal, montoIva, vendedor }) {
  return {
    IdVenta: row?.IdVenta ?? row?.id_venta ?? null,
    FechaVenta: row?.FechaVenta ?? row?.fecha_venta ?? null,
    NombreCliente: row?.NombreCliente ?? row?.nombre_cliente ?? cliente,
    Subtotal: row?.Subtotal ?? row?.subtotal ?? subtotal,
    MontoIva: row?.MontoIva ?? row?.monto_iva ?? montoIva,
    Ajuste: Number(row?.Ajuste ?? row?.ajuste ?? 0),
    MotivoAjuste: row?.MotivoAjuste ?? row?.motivo_ajuste ?? "",
    Total: row?.Total ?? row?.total ?? 0,
    MetodoPago: row?.MetodoPago ?? row?.metodo_pago ?? "Efectivo",
    Notas: row?.Notas ?? row?.notas ?? "",
    Vendedor: row?.Vendedor ?? row?.vendedor ?? vendedor,
    Estado: row?.Estado ?? row?.estado ?? "COMPLETADA",
    FechaAnulacion: row?.FechaAnulacion ?? row?.fecha_anulacion ?? null,
    MotivoAnulacion: row?.MotivoAnulacion ?? row?.motivo_anulacion ?? null,
  };
}

// Fila de la lista de ventas (incluye Concepto).
export function normalizeVenta(row) {
  let concepto = row?.Concepto || row?.concepto || "";
  if (!concepto) {
    const rawItems = row?.Items || row?.items;
    if (Array.isArray(rawItems) && rawItems.length > 0) {
      concepto = rawItems
        .map((i) => `${i.cantidad || i.Cantidad || 1}x ${i.nombre_producto || i.nombre || i.NombreProducto || "Artículo"}`)
        .join(", ");
    } else {
      concepto = row?.Notas || row?.notas || "Venta en mostrador";
    }
  }

  return {
    ...normalizarBase(row, { cliente: "", subtotal: null, montoIva: null, vendedor: "Mostrador" }),
    Concepto: concepto,
  };
}

// Venta completa de la página de detalle (incluye Items).
export function normalizeVentaDetalle(row) {
  return {
    ...normalizarBase(row, { cliente: "Mostrador", subtotal: 0, montoIva: 0, vendedor: "-" }),
    Items: Array.isArray(row?.Items ?? row?.items) ? (row?.Items ?? row?.items) : [],
  };
}

export function normalizeLinea(l) {
  return {
    cantidad: Number(l?.Cantidad ?? l?.cantidad ?? 0),
    precio_unitario: Number(l?.PrecioUnitario ?? l?.precio_unitario ?? 0),
    subtotal: Number(l?.Subtotal ?? l?.subtotal ?? 0),
    nombre_producto: (l?.NombreProducto ?? l?.nombre_producto ?? "").toString(),
  };
}

// Convierte una venta (normalizada o cruda) y sus líneas a las props de <TicketTermico />.
export function ventaATicketProps(venta, lineas) {
  const ajusteNum = Number(venta.Ajuste);
  const hayAjuste = ajusteNum !== 0 && !Number.isNaN(ajusteNum);
  const metodoPago = venta.MetodoPago ?? venta.metodo_pago ?? "Efectivo";
  const montoIva = Number(venta.MontoIva ?? venta.monto_iva ?? 0);
  const anulado = esVentaAnulada(venta);
  const fechaAnulacion = anulado
    ? formatoFechaAnulacion(venta.FechaAnulacion ?? venta.fecha_anulacion)
    : null;
  const motivoRaw = anulado
    ? (venta.MotivoAnulacion ?? venta.motivo_anulacion ?? "").toString().trim()
    : "";
  return {
    subtitulo: "Duplicados de Llaves • Programación de Módulos",
    folio: venta.IdVenta ?? venta.id_venta,
    fecha: formatFechaHoraDetallada(venta.FechaVenta ?? venta.fecha_venta),
    cliente: venta.NombreCliente ?? venta.nombre_cliente ?? "Mostrador",
    lineas: lineas.map((it) => ({
      cantidad: it.cantidad,
      nombre: it.nombre_producto ?? it.nombre,
      codigoUbicacion: it.codigoUbicacion,
      nota: it.nota,
      subtotal: it.subtotal,
    })),
    ajuste: hayAjuste ? ajusteNum : 0,
    sumaLineas: Number(venta.Subtotal ?? 0) - Number(venta.Ajuste),
    motivoAjuste: venta.MotivoAjuste,
    subtotal: venta.Subtotal ?? venta.subtotal ?? 0,
    iva: montoIva > 0 ? (venta.MontoIva ?? venta.monto_iva) : null,
    total: venta.Total ?? venta.total ?? 0,
    metodoPago,
    // La BD no guarda el monto recibido: en reimpresiones solo se muestra si viene con valor.
    mostrarRecibido:
      (venta.MetodoPago ?? venta.metodo_pago) === "Efectivo" &&
      Number(venta.MontoRecibido ?? venta.monto_recibido ?? 0) > 0,
    montoRecibido: venta.MontoRecibido ?? venta.monto_recibido ?? 0,
    cambio: venta.Cambio ?? venta.cambio ?? 0,
    anulado,
    fechaAnulacion,
    motivoAnulacion: motivoRaw || null,
  };
}
