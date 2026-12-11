import { useState, useMemo } from "react";
import { extractVehicleContext } from "../utils/automotriz";

export function useVincularRefaccion({ addItem, setAddedFeedback, catalogo }) {
  // Modal para vincular refacción / salida de inventario a un servicio
  const [vincularModal, setVincularModal] = useState({
    isOpen: false,
    serviceKey: null,
    serviceName: "",
    serviceNote: "",
    searchQuery: "",
    detectedBrand: "",
    detectedComponent: "",
  });

  // Abrir modal de vincular refacción a una línea de servicio
  const handleOpenVincularRefaccion = (serviceLine) => {
    const combinedText = `${serviceLine.nombre || ""} ${serviceLine.nota || ""}`;
    const detected = extractVehicleContext(combinedText);

    setVincularModal({
      isOpen: true,
      serviceKey: serviceLine.key,
      serviceName: serviceLine.nombre,
      serviceNote: serviceLine.nota || "",
      searchQuery: detected.query || "",
      detectedBrand: detected.brand,
      detectedComponent: detected.component,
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
    setVincularModal({
      isOpen: false,
      serviceKey: null,
      serviceName: "",
      serviceNote: "",
      searchQuery: "",
      detectedBrand: "",
      detectedComponent: "",
    });
    setTimeout(() => setAddedFeedback(null), 1800);
  };

  // Artículos físicos filtrados para el modal de vincular refacción
  const articulosParaVincular = useMemo(() => {
    if (!vincularModal.isOpen) return [];
    const q = vincularModal.searchQuery.trim().toLowerCase();
    const allItems = catalogo.articulos || [];

    // Solo artículos físicos (no servicios)
    const soloFisicos = allItems.filter(
      (it) => !it.EsServicio && it.ClasificacionCategoria !== "Servicio" && it.NombreCategoria !== "Servicios"
    );

    if (!q) {
      return soloFisicos.slice(0, 40);
    }

    // Dividir términos de búsqueda (ej. "chapa honda" busca items que contengan "chapa" Y "honda")
    const terms = q.split(/\s+/).filter(Boolean);

    return soloFisicos.filter((it) => {
      const nombre = (it.Nombre || "").toLowerCase();
      const codigo = (it.CodigoUbicacion || "").toLowerCase();
      const marca = (it.CompatibilidadMarca || "").toLowerCase();
      const cat = (it.NombreCategoria || "").toLowerCase();
      const combo = `${nombre} ${codigo} ${marca} ${cat}`;

      return terms.every((t) => combo.includes(t));
    });
  }, [vincularModal.isOpen, vincularModal.searchQuery, catalogo.articulos]);

  return { vincularModal, setVincularModal, handleOpenVincularRefaccion, handleSelectRefaccionToLink, articulosParaVincular };
}
