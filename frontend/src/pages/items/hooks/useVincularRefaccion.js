import { useMemo, useState } from "react";
import { itemsService } from "../../../services/items.service";
import { inventarioService } from "../../../services/inventario.service";

export function useVincularRefaccion({ items, setItems, activeTab, loadMovimientos, userId }) {
  // Modal: Vincular Refacción a Servicio (Salida de Stock)
  const [vincularServicio, setVincularServicio] = useState(null);
  const [refaccionBusqueda, setRefaccionBusqueda] = useState("");
  const [refaccionSeleccionada, setRefaccionSeleccionada] = useState(null);
  const [refaccionCantidad, setRefaccionCantidad] = useState("1");
  const [refaccionNota, setRefaccionNota] = useState("");
  const [isSavingRefaccion, setIsSavingRefaccion] = useState(false);
  const [refaccionError, setRefaccionError] = useState(null);
  const [refaccionSuccess, setRefaccionSuccess] = useState(null);

  function openVincularRefaccionModal(serviceItem) {
    setVincularServicio(serviceItem);
    setRefaccionBusqueda("");
    const currentRefId = serviceItem.IdItemRefaccion ?? serviceItem.id_item_refaccion;
    const currentPart = currentRefId
      ? items.find((it) => (it.IdItem ?? it.id_item) === currentRefId)
      : null;
    setRefaccionSeleccionada(currentPart || null);
    setRefaccionCantidad(String(serviceItem.CantidadRefaccion ?? serviceItem.cantidad_refaccion ?? 1));
    setRefaccionNota(`Consumo en servicio: ${serviceItem.Nombre}`);
    setRefaccionError(null);
    setRefaccionSuccess(null);
  }

  const refaccionesDisponibles = useMemo(() => {
    const fisicos = items.filter((it) => !it.EsServicio && it.Activo);
    if (!refaccionBusqueda.trim()) return fisicos.slice(0, 40);
    const q = refaccionBusqueda.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    return fisicos
      .filter((it) => {
        const target = `${it.Nombre || ""} ${it.CompatibilidadMarca || ""} ${it.CodigoUbicacion || ""} ${it.IdItem || ""}`.toLowerCase();
        return tokens.every((token) => target.includes(token));
      })
      .slice(0, 40);
  }, [items, refaccionBusqueda]);

  async function handleGuardarRefaccionVinculada(e) {
    if (e) e.preventDefault();
    if (!vincularServicio) return;
    const servId = vincularServicio.IdItem ?? vincularServicio.id_item;
    const cant = Math.max(1, parseInt(refaccionCantidad, 10) || 1);
    const refId = refaccionSeleccionada ? (refaccionSeleccionada.IdItem ?? refaccionSeleccionada.id_item) : null;

    setIsSavingRefaccion(true);
    setRefaccionError(null);
    try {
      await itemsService.actualizarItem(servId, {
        IdItemRefaccion: refId,
        CantidadRefaccion: cant,
      });

      // Actualizar estado local inmediatamente
      setItems((prev) =>
        prev.map((it) => {
          if ((it.IdItem ?? it.id_item) === servId) {
            return {
              ...it,
              IdItemRefaccion: refId,
              id_item_refaccion: refId,
              CantidadRefaccion: cant,
              cantidad_refaccion: cant,
              NombreRefaccionVinculada: refaccionSeleccionada?.Nombre || null,
              StockRefaccionVinculada: refaccionSeleccionada?.StockActual ?? null,
              UbicacionRefaccionVinculada: refaccionSeleccionada?.CodigoUbicacion || null,
            };
          }
          return it;
        })
      );

      setRefaccionSuccess(
        refId
          ? `¡Vinculación guardada! Al vender este servicio en el POS, se agregará automáticamente "${refaccionSeleccionada?.Nombre}" (x${cant}) con precio $0.`
          : "Refacción desvinculada del servicio correctamente."
      );
      setTimeout(() => {
        setVincularServicio(null);
        setRefaccionSeleccionada(null);
        setRefaccionSuccess(null);
      }, 1600);
    } catch (err) {
      setRefaccionError(err?.message || "No se pudo actualizar la vinculación de la refacción.");
    } finally {
      setIsSavingRefaccion(false);
    }
  }

  async function handleDesvincularRefaccion() {
    if (!vincularServicio) return;
    const servId = vincularServicio.IdItem ?? vincularServicio.id_item;
    setIsSavingRefaccion(true);
    setRefaccionError(null);
    try {
      await itemsService.actualizarItem(servId, {
        IdItemRefaccion: null,
        CantidadRefaccion: 1,
      });

      setItems((prev) =>
        prev.map((it) => {
          if ((it.IdItem ?? it.id_item) === servId) {
            return {
              ...it,
              IdItemRefaccion: null,
              id_item_refaccion: null,
              CantidadRefaccion: 1,
              cantidad_refaccion: 1,
              NombreRefaccionVinculada: null,
              StockRefaccionVinculada: null,
              UbicacionRefaccionVinculada: null,
            };
          }
          return it;
        })
      );

      setRefaccionSuccess("Refacción desvinculada del servicio.");
      setTimeout(() => {
        setVincularServicio(null);
        setRefaccionSeleccionada(null);
        setRefaccionSuccess(null);
      }, 1200);
    } catch (err) {
      setRefaccionError(err?.message || "No se pudo desvincular la refacción.");
    } finally {
      setIsSavingRefaccion(false);
    }
  }

  async function handleConfirmarSalidaRefaccion(e) {
    if (e) e.preventDefault();
    if (!refaccionSeleccionada) {
      setRefaccionError("Por favor selecciona una refacción física de la lista.");
      return;
    }
    const cant = Math.max(1, parseInt(refaccionCantidad, 10) || 1);
    setIsSavingRefaccion(true);
    setRefaccionError(null);
    try {
      await inventarioService.registrarConsumoRefaccion({
        idItemRefaccion: refaccionSeleccionada.IdItem ?? refaccionSeleccionada.id_item,
        idItemServicio: vincularServicio?.IdItem ?? vincularServicio?.id_item,
        cantidad: cant,
        idUsuario: userId,
        motivo: refaccionNota.trim() || `Consumo en servicio: ${vincularServicio?.Nombre}`,
      });

      // Actualizar el stock del item en el estado local
      const partId = refaccionSeleccionada.IdItem ?? refaccionSeleccionada.id_item;
      setItems((prev) =>
        prev.map((it) =>
          (it.IdItem ?? it.id_item) === partId
            ? { ...it, StockActual: Math.max(0, Number(it.StockActual ?? 0) - cant) }
            : it
        )
      );

      if (activeTab === "KARDEX") {
        loadMovimientos();
      }

      setRefaccionSuccess(`¡Salida registrada! Se descontaron ${cant} pz(s) de "${refaccionSeleccionada.Nombre}".`);
      setTimeout(() => {
        setVincularServicio(null);
        setRefaccionSeleccionada(null);
        setRefaccionSuccess(null);
      }, 1500);
    } catch (err) {
      setRefaccionError(err?.message || "Error al registrar la salida de la refacción.");
    } finally {
      setIsSavingRefaccion(false);
    }
  }

  return {
    vincularServicio,
    setVincularServicio,
    refaccionBusqueda,
    setRefaccionBusqueda,
    refaccionSeleccionada,
    setRefaccionSeleccionada,
    refaccionCantidad,
    setRefaccionCantidad,
    isSavingRefaccion,
    refaccionError,
    refaccionSuccess,
    openVincularRefaccionModal,
    refaccionesDisponibles,
    handleGuardarRefaccionVinculada,
    handleDesvincularRefaccion,
    handleConfirmarSalidaRefaccion,
  };
}
