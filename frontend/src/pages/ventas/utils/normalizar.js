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
    IdVenta: row?.IdVenta ?? row?.id_venta ?? null,
    FechaVenta: row?.FechaVenta ?? row?.fecha_venta ?? null,
    NombreCliente: row?.NombreCliente ?? row?.nombre_cliente ?? "",
    Subtotal: row?.Subtotal ?? row?.subtotal ?? null,
    MontoIva: row?.MontoIva ?? row?.monto_iva ?? null,
    Ajuste: Number(row?.Ajuste ?? row?.ajuste ?? 0),
    MotivoAjuste: row?.MotivoAjuste ?? row?.motivo_ajuste ?? "",
    Total: row?.Total ?? row?.total ?? 0,
    MetodoPago: row?.MetodoPago ?? row?.metodo_pago ?? "Efectivo",
    Notas: row?.Notas ?? row?.notas ?? "",
    Vendedor: row?.Vendedor ?? row?.vendedor ?? "Mostrador",
    Estado: row?.Estado ?? row?.estado ?? "COMPLETADA",
    FechaAnulacion: row?.FechaAnulacion ?? row?.fecha_anulacion ?? null,
    MotivoAnulacion: row?.MotivoAnulacion ?? row?.motivo_anulacion ?? null,
    Concepto: concepto,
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
