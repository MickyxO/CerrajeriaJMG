import { useState } from "react";
import { extractVehicleContext } from "../utils/automotriz";
import { useBusquedaRefacciones } from "../../../hooks/useBusquedaRefacciones";

const MODAL_CERRADO = {
  isOpen: false,
  serviceKey: null,
  serviceId: null,
  serviceName: "",
  serviceNote: "",
  searchQuery: "",
  detectedBrand: "",
  detectedModel: "",
  detectedYear: "",
  detectedComponent: "",
  suggestedQuery: "",
};

export function useVincularRefaccion({ addItem, setAddedFeedback, catalogo, vehiculoVenta = null }) {
  // Modal para vincular refacción / salida de inventario a un servicio
  const [vincularModal, setVincularModal] = useState(MODAL_CERRADO);

  // Abrir modal de vincular refacción a una línea de servicio
  const handleOpenVincularRefaccion = (serviceLine) => {
    const combinedText = `${serviceLine.nombre || ""} ${serviceLine.nota || ""}`;
    const detected = extractVehicleContext(combinedText);

    // El texto detectado es solo una sugerencia (chips): no filtra hasta que el usuario la active.
    setVincularModal({
      isOpen: true,
      serviceKey: serviceLine.key,
      serviceId: serviceLine.id ?? null,
      serviceName: serviceLine.nombre,
      serviceNote: serviceLine.nota || "",
      searchQuery: "",
      detectedBrand: detected.brand,
      detectedModel: detected.model,
      detectedYear: detected.year,
      detectedComponent: detected.component,
      suggestedQuery: detected.query || "",
    });
  };

  // Seleccionar refacción del modal para vincularla al servicio con precio $0 y salida de stock
  const handleSelectRefaccionToLink = (partItem) => {
    if (!vincularModal.serviceKey) return;
    const parentKey = vincularModal.serviceKey;
    const parentName = vincularModal.serviceName;
    const parentNote = vincularModal.serviceNote;
    const customKey = `REFACCION:${parentKey}:${partItem.IdItem}`;

    addItem(
      {
        ...partItem,
        PrecioVenta: 0.0,
        nota: `Refacción en: ${parentName}${parentNote ? ` (${parentNote})` : ""}`,
        refaccionDeKey: parentKey,
      },
      1,
      customKey
    );

    setAddedFeedback({ name: partItem.Nombre, code: "Refacción Vinculada" });
    setVincularModal(MODAL_CERRADO);
    setTimeout(() => setAddedFeedback(null), 1800);
  };

  // Búsqueda en servidor (debounce + cancelación) con filtro de vehículo y respaldo local tolerante.
  const busqueda = useBusquedaRefacciones({
    activo: vincularModal.isOpen,
    texto: vincularModal.searchQuery,
    idServicio: vincularModal.serviceId,
    vehiculo: vehiculoVenta,
    articulosLocales: catalogo.articulos,
  });

  return {
    vincularModal,
    setVincularModal,
    handleOpenVincularRefaccion,
    handleSelectRefaccionToLink,
    busqueda,
    cerrarVincularModal: () => setVincularModal(MODAL_CERRADO),
  };
}
