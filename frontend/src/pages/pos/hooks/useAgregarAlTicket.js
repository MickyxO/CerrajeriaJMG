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
    const precioInicial = Number(servItem.PrecioVenta);
    setEditingPriceKey(serviceKey);
    setEditingPriceVal(Number.isFinite(precioInicial) && precioInicial > 0 ? String(precioInicial) : "");
  };

  // Agregar producto o servicio al ticket.
  // Si el servicio tiene un kit de refacciones (item.Componentes) o una refacción vinculada legada,
  // se agregan automáticamente sus componentes al ticket a $0 agrupados bajo el servicio.
  const handleAddItemWithLinkedPart = useCallback(
    (item, cantidad = 1, customKey = null) => {
      if (!item) return;
      const isService = isServiceFlag(item.EsServicio);

      // Resolver lista de componentes del kit (con respaldo a columna legada id_item_refaccion)
      let componentes = [];
      if (isService) {
        if (Array.isArray(item.Componentes) && item.Componentes.length > 0) {
          componentes = item.Componentes;
        } else if (item.IdItemRefaccion || item.id_item_refaccion) {
          const refId = Number(item.IdItemRefaccion || item.id_item_refaccion);
          componentes = [
            {
              IdItem: refId,
              Nombre: item.NombreRefaccionVinculada || "Refacción Vinculada",
              Cantidad: Number(item.CantidadRefaccion || item.cantidad_refaccion || 1) || 1,
              StockActual: item.StockRefaccionVinculada ?? 0,
              CodigoUbicacion: item.UbicacionRefaccionVinculada || null,
            },
          ];
        }
      }

      if (isService && componentes.length > 0) {
        const parentKey = customKey || `SERVICE:${item.IdItem}_${Date.now()}`;
        // 1. Agregar el servicio principal al carrito
        addItem(item, cantidad, parentKey);

        // 2. Agregar cada componente del kit con precio $0 agrupado bajo el servicio
        for (const comp of componentes) {
          const compId = Number(comp.IdItem ?? comp.IdItemHijo);
          if (!compId) continue;
          const cantConfig = Math.max(1, Math.floor(Number(comp.Cantidad) || 1));
          const compQty = cantConfig * cantidad;
          const matchedPart = catalogo.articulos.find((a) => Number(a.IdItem) === compId);

          const notaComponente =
            componentes.length > 1
              ? `Kit de: ${item.Nombre}`
              : `Refacción vinculada a: ${item.Nombre}`;

          const partPayload = matchedPart
            ? {
                ...matchedPart,
                PrecioVenta: 0.0,
                nota: notaComponente,
                refaccionDeKey: parentKey,
                piezasPorServicio: cantConfig,
              }
            : {
                IdItem: compId,
                Nombre: comp.Nombre || "Refacción del kit",
                PrecioVenta: 0.0,
                EsServicio: false,
                StockActual: comp.StockActual ?? 0,
                CodigoUbicacion: comp.CodigoUbicacion || null,
                nota: notaComponente,
                refaccionDeKey: parentKey,
                piezasPorServicio: cantConfig,
              };

          addItem(partPayload, compQty, `REFACCION:${parentKey}:${compId}`);
        }

        setAddedFeedback({
          name: item.Nombre,
          code:
            componentes.length > 1
              ? `Kit (${componentes.length} refacciones)`
              : "Servicio + Refacción Vinculada",
        });
        setTimeout(() => setAddedFeedback(null), 1800);
        return;
      }

      // Flujo normal para artículos físicos o servicios sin kit/refacción predeterminada
      addItem(item, cantidad, customKey);
      setAddedFeedback({ name: item.Nombre, code: item.CodigoUbicacion || item.CompatibilidadMarca || "" });
      setTimeout(() => setAddedFeedback(null), 1800);
    },
    [addItem, catalogo.articulos, setAddedFeedback]
  );

  return { servicioGeneralItem, handleAddQuickService, handleAddItemWithLinkedPart };
}
