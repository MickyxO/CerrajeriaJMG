import { useMemo, useCallback } from "react";
import { esItemServicioGeneral, isServiceFlag } from "../utils/servicios";

export function useAgregarAlTicket({ catalogo, setChargeError, addItem, setEditingPriceKey, setEditingPriceVal, setAddedFeedback }) {
  // Manejo de Servicio General rápido
  // Se busca en el catálogo cargado un servicio llamado "Servicio General" / "Servicio rápido"
  // (sin importar mayúsculas ni acentos). No se usa un ID fijo ni se crea nada en la BD.
  const servicioGeneralItem = useMemo(
    () => catalogo.articulos.find(esItemServicioGeneral) || null,
    [catalogo.articulos]
  );

  const handleAddQuickService = () => {
    const servItem = servicioGeneralItem;
    if (!servItem) {
      setChargeError(
        'No se encontró el servicio "Servicio General" en el catálogo. Créalo en Artículos (marcado como servicio) para usar el servicio rápido.'
      );
      return;
    }
    setChargeError("");
    const serviceKey = `SERVICE:${Date.now()}`;
    addItem(servItem, 1, serviceKey);
    setEditingPriceKey(serviceKey);
    setEditingPriceVal("");
  };

  // Agregar producto o servicio al ticket.
  // Si el servicio tiene una refacción vinculada en el catálogo, se agrega automáticamente al ticket
  // vinculada al servicio con precio $0 y la cantidad configurada para marcar su salida de stock.
  const handleAddItemWithLinkedPart = useCallback(
    (item, cantidad = 1, customKey = null) => {
      if (!item) return;
      const isService = isServiceFlag(item.EsServicio);
      const refId = item.IdItemRefaccion || item.id_item_refaccion;

      if (isService && refId) {
        const parentKey = customKey || `SERVICE:${item.IdItem}_${Date.now()}`;
        // 1. Agregar el servicio principal al carrito
        addItem(item, cantidad, parentKey);

        // 2. Buscar o armar el ítem de la refacción física
        const cantRefConfigurada = Number(item.CantidadRefaccion || item.cantidad_refaccion || 1) || 1;
        const refQty = cantRefConfigurada * cantidad;
        const matchedPart = catalogo.articulos.find((a) => Number(a.IdItem) === Number(refId));

        const partPayload = matchedPart
          ? {
              ...matchedPart,
              PrecioVenta: 0.0,
              nota: `Refacción vinculada a: ${item.Nombre}`,
              refaccionDeKey: parentKey,
            }
          : {
              IdItem: refId,
              Nombre: item.NombreRefaccionVinculada || "Refacción Vinculada",
              PrecioVenta: 0.0,
              EsServicio: false,
              StockActual: item.StockRefaccionVinculada ?? 0,
              CodigoUbicacion: item.UbicacionRefaccionVinculada || null,
              nota: `Refacción vinculada a: ${item.Nombre}`,
              refaccionDeKey: parentKey,
            };

        // 3. Agregar la refacción vinculada con costo $0 para descontar de inventario
        addItem(partPayload, refQty, `REFACCION:${parentKey}:${refId}`);
        setAddedFeedback({ name: item.Nombre, code: "Servicio + Refacción Vinculada" });
        setTimeout(() => setAddedFeedback(null), 1800);
        return;
      }

      // Flujo normal para artículos físicos o servicios sin refacción predeterminada
      addItem(item, cantidad, customKey);
      setAddedFeedback({ name: item.Nombre, code: item.CodigoUbicacion || item.CompatibilidadMarca || "" });
      setTimeout(() => setAddedFeedback(null), 1800);
    },
    [addItem, catalogo.articulos, setAddedFeedback]
  );

  return { servicioGeneralItem, handleAddQuickService, handleAddItemWithLinkedPart };
}
