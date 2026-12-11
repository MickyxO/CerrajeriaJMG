import { useState, useMemo } from "react";
import { RESIDENCIAL_FAST_KEYS } from "../utils/constantes";
import { getShortResidentialCode, findResidentialItem } from "../utils/residencial";

export function useAtajosResidenciales({ catalogo, addItem, setAddedFeedback }) {
  // Sub-menú de modelos frecuentes residenciales (ej. LLAVE_SENCILLA -> R1, R52, etc.)
  const [activeFastKeySubmenu, setActiveFastKeySubmenu] = useState(null);

  // Configuración del botón rápido activo en el sub-menú
  const activeKeyConfig = useMemo(() => {
    if (!activeFastKeySubmenu) return null;
    return RESIDENCIAL_FAST_KEYS.find((k) => k.id === activeFastKeySubmenu) || null;
  }, [activeFastKeySubmenu]);

  // Modelos calculados para el sub-menú activo de la categoría residencial seleccionada:
  // Filtra dinámicamente únicamente los artículos activos con AlertaStock activo
  const modelsForActiveSubmenu = useMemo(() => {
    if (!activeKeyConfig) return [];
    const allArticulos = catalogo.articulos || [];

    const catIds = activeKeyConfig.categoriaIds || [];
    const catMatches = activeKeyConfig.categoriaMatch || [];

    const itemsDeCategoria = allArticulos.filter((it) => {
      // Excluir inactivos y items sin control de stock
      if (it.Activo === false) return false;
      if (!it.AlertaStock) return false;

      // 1. Match por IdCategoria
      if (catIds.includes(Number(it.IdCategoria))) return true;

      // 2. Match por nombre de categoría
      const catName = String(it.NombreCategoria || "").toLowerCase();
      if (catMatches.some((m) => catName.includes(m))) return true;

      // 3. Match especial por nombre del item (ej: "tetra" para Llave Tetra)
      if (activeKeyConfig.id === "LLAVE_TETRA" && String(it.Nombre || "").toLowerCase().includes("tetra")) {
        return true;
      }

      return false;
    });

    // Ordenar alfabéticamente por código visual corto
    itemsDeCategoria.sort((a, b) => {
      const codeA = getShortResidentialCode(a.Nombre);
      const codeB = getShortResidentialCode(b.Nombre);
      return codeA.localeCompare(codeB, "es", { numeric: true, sensitivity: "base" });
    });

    return itemsDeCategoria.map((item) => ({
      code: getShortResidentialCode(item.Nombre),
      item: item,
      stock: item.StockActual != null ? Number(item.StockActual) : null,
      ubicacion: item.CodigoUbicacion || null,
      precio: Number(item.PrecioVenta) || activeKeyConfig.precio,
    }));
  }, [activeKeyConfig, catalogo.articulos]);

  // Manejo de Venta Rápida Residencial / Apertura de Sub-menú
  const handleFastKeyClick = (keyBtn) => {
    if (keyBtn.hasSubmenu) {
      setActiveFastKeySubmenu((prev) => (prev === keyBtn.id ? null : keyBtn.id));
    } else {
      // Directo sin submenú (Puntos Corta o Rectangular TR5)
      setActiveFastKeySubmenu(null);
      const allArticulos = catalogo.articulos || [];
      let targetItem = null;

      if (keyBtn.id === "RECTANGULAR_TR5") {
        targetItem = findResidentialItem(allArticulos, "TR5");
      } else if (keyBtn.id === "PUNTOS_CORTA") {
        targetItem = findResidentialItem(allArticulos, "Puntos Corta");
      }

      if (targetItem) {
        addItem(targetItem, 1);
        setAddedFeedback({ name: targetItem.Nombre, code: keyBtn.nombre });
      } else {
        addItem(
          {
            IdItem: keyBtn.id,
            Nombre: keyBtn.nombre,
            PrecioVenta: keyBtn.precio,
            EsServicio: false,
            AlertaStock: false,
          },
          1
        );
        setAddedFeedback({ name: keyBtn.nombre, code: keyBtn.nombre });
      }
      setTimeout(() => setAddedFeedback(null), 1800);
    }
  };

  // Seleccionar modelo específico del sub-menú para descontar stock real
  const handleSelectSubmenuModel = (matchedItem, modelCode, defaultPrice, categoryName) => {
    if (matchedItem) {
      addItem(matchedItem, 1);
      setAddedFeedback({ name: matchedItem.Nombre, code: modelCode });
    } else {
      addItem(
        {
          IdItem: `QUICK_${modelCode}`,
          Nombre: `${categoryName} (${modelCode})`,
          PrecioVenta: defaultPrice,
          EsServicio: false,
          AlertaStock: false,
        },
        1
      );
      setAddedFeedback({ name: `${categoryName} (${modelCode})`, code: modelCode });
    }
    setTimeout(() => setAddedFeedback(null), 1800);
  };

  return { activeFastKeySubmenu, setActiveFastKeySubmenu, activeKeyConfig, modelsForActiveSubmenu, handleFastKeyClick, handleSelectSubmenuModel };
}
