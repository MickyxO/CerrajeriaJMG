import { useState, useRef, useEffect, useMemo } from "react";
import { extractAutomotiveMetadata } from "../utils/automotriz";

export function useNavegacionCatalogo({ setActiveFastKeySubmenu, catalogo }) {
  // Macro-Pestañas: RESIDENCIAL | AUTOMOTRIZ | ACCESORIOS | SERVICIOS
  const [macroTab, setMacroTab] = useState("RESIDENCIAL");
  // Subcategoría activa: null = muestra cuadros grandes de subcategorías; 'TODOS' o número = muestra productos
  const [subCategoriaId, setSubCategoriaId] = useState(null);

  // Filtros especializados para la categoría automotriz activa
  const [autoBrandFilter, setAutoBrandFilter] = useState("TODAS");
  const [autoButtonsFilter, setAutoButtonsFilter] = useState("TODOS");
  const [autoMechanismFilter, setAutoMechanismFilter] = useState("TODOS");
  const [autoOnlyInStock, setAutoOnlyInStock] = useState(false);
  const [autoModelSearch, setAutoModelSearch] = useState("");

  // Omnibox de búsqueda unificada
  const [searchQuery, setSearchQuery] = useState("");
  const [searchByCoordinateOnly, setSearchByCoordinateOnly] = useState(false);
  const searchInputRef = useRef(null);

  // Autofocus en búsqueda (únicamente en dispositivos no táctiles)
  useEffect(() => {
    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia("(pointer: coarse)").matches);
    if (!isTouch) {
      searchInputRef.current?.focus();
    }
  }, []);

  // Restablecer filtros automotrices
  const resetAutoFilters = () => {
    setAutoBrandFilter("TODAS");
    setAutoButtonsFilter("TODOS");
    setAutoMechanismFilter("TODOS");
    setAutoOnlyInStock(false);
    setAutoModelSearch("");
  };

  // Cambiar de Macro-Pestaña
  const handleMacroTabChange = (tab) => {
    setMacroTab(tab);
    setSubCategoriaId(null);
    setActiveFastKeySubmenu(null);
    setSearchQuery("");
    resetAutoFilters();
    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia("(pointer: coarse)").matches);
    if (!isTouch) {
      searchInputRef.current?.focus();
    }
  };

  // Seleccionar Subcategoría
  const handleSelectSubcategoria = (catId) => {
    setSubCategoriaId(catId);
    resetAutoFilters();
  };

  // Categorías agrupadas por Macro-Pestaña
  const categoriasPorMacro = useMemo(() => {
    const all = catalogo.categorias || [];
    return {
      RESIDENCIAL: all.filter(
        (c) => c.Clasificacion === "Residencial" && c.NombreCategoria !== "Libre"
      ),
      AUTOMOTRIZ: all.filter((c) => c.Clasificacion === "Automotriz"),
      ACCESORIOS: all.filter((c) => c.Clasificacion === "Accesorios"),
      SERVICIOS: all.filter(
        (c) => c.Clasificacion === "Servicio" || c.NombreCategoria === "Servicios"
      ),
    };
  }, [catalogo.categorias]);

  // Todos los artículos pertenecientes a la macro-pestaña activa
  const articulosEnMacroActiva = useMemo(() => {
    const allItems = catalogo.articulos || [];
    if (macroTab === "RESIDENCIAL") {
      return allItems.filter(
        (it) => it.ClasificacionCategoria === "Residencial" && it.NombreCategoria !== "Libre"
      );
    }
    if (macroTab === "AUTOMOTRIZ") {
      return allItems.filter((it) => it.ClasificacionCategoria === "Automotriz");
    }
    if (macroTab === "ACCESORIOS") {
      return allItems.filter((it) => it.ClasificacionCategoria === "Accesorios");
    }
    if (macroTab === "SERVICIOS") {
      return allItems.filter(
        (it) =>
          it.ClasificacionCategoria === "Servicio" ||
          it.NombreCategoria === "Servicios" ||
          it.EsServicio === true
      );
    }
    return allItems;
  }, [catalogo.articulos, macroTab]);

  // Artículos de la subcategoría automotriz activa
  const articulosSubcategoriaAutomotriz = useMemo(() => {
    if (macroTab !== "AUTOMOTRIZ" || subCategoriaId === null || subCategoriaId === "TODOS") {
      return [];
    }
    return articulosEnMacroActiva.filter(
      (it) => String(it.IdCategoria) === String(subCategoriaId)
    );
  }, [macroTab, subCategoriaId, articulosEnMacroActiva]);

  // Opciones dinámicas para los filtros automotrices
  const autoFilterOptions = useMemo(() => {
    if (articulosSubcategoriaAutomotriz.length === 0) {
      return { brands: [], hasButtons: false, buttonsList: [], mechanismsList: [] };
    }

    const brandCounts = {};
    const buttonSet = new Set();
    const mechSet = new Set();

    for (const item of articulosSubcategoriaAutomotriz) {
      const meta = extractAutomotiveMetadata(item);
      brandCounts[meta.brand] = (brandCounts[meta.brand] || 0) + 1;
      if (meta.buttons) buttonSet.add(meta.buttons);
      if (meta.mechanism) mechSet.add(meta.mechanism);
    }

    const sortedBrands = Object.entries(brandCounts)
      .sort((a, b) => {
        if (a[0] === "Otros") return 1;
        if (b[0] === "Otros") return -1;
        return b[1] - a[1];
      })
      .map(([name, count]) => ({ name, count }));

    const buttonsList = ["2", "3", "4", "5+"].filter((b) => buttonSet.has(b));
    const mechanismsList = ["Abatible", "Presencia", "Control", "Inserto", "Hueca"].filter((m) => mechSet.has(m));

    return {
      brands: sortedBrands,
      hasButtons: buttonsList.length > 0,
      buttonsList,
      mechanismsList,
    };
  }, [articulosSubcategoriaAutomotriz]);

  // Artículos filtrados para la vista de productos
  const articulosParaMostrar = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    // Caso A: Si hay una subcategoría seleccionada (o 'TODOS' dentro de la macro-pestaña)
    // El buscador se acopla estrictamente a los artículos de esta categoría
    if (subCategoriaId !== null) {
      let items = [];
      if (subCategoriaId === "TODOS") {
        items = articulosEnMacroActiva;
      } else {
        items = articulosEnMacroActiva.filter(
          (it) => String(it.IdCategoria) === String(subCategoriaId)
        );
      }

      // Si estamos en AUTOMOTRIZ, aplicar filtros especializados de automotriz
      if (macroTab === "AUTOMOTRIZ") {
        if (autoBrandFilter !== "TODAS") {
          items = items.filter((it) => {
            const meta = extractAutomotiveMetadata(it);
            return meta.brand === autoBrandFilter;
          });
        }

        if (autoButtonsFilter !== "TODOS") {
          items = items.filter((it) => {
            const meta = extractAutomotiveMetadata(it);
            return meta.buttons === autoButtonsFilter;
          });
        }

        if (autoMechanismFilter !== "TODOS") {
          items = items.filter((it) => {
            const meta = extractAutomotiveMetadata(it);
            return meta.mechanism === autoMechanismFilter;
          });
        }

        if (autoOnlyInStock) {
          items = items.filter((it) => Number(it.StockActual || 0) > 0);
        }

        if (autoModelSearch.trim()) {
          const qModel = autoModelSearch.trim().toLowerCase();
          items = items.filter((it) => {
            const n = String(it.Nombre || "").toLowerCase();
            const m = String(it.CompatibilidadMarca || "").toLowerCase();
            const c = String(it.CodigoUbicacion || "").toLowerCase();
            return n.includes(qModel) || m.includes(qModel) || c.includes(qModel);
          });
        }
      }

      // Si además hay texto en el Omnibox de búsqueda, filtrar dentro de esta categoría
      if (q) {
        items = items.filter((it) => {
          const codigo = String(it.CodigoUbicacion || "").trim().toLowerCase();

          // Si está activo el modo exclusivo por coordenada
          if (searchByCoordinateOnly) {
            if (!codigo) return false;
            return codigo === q || codigo.startsWith(q) || codigo.includes(q);
          }

          const nombre = String(it.Nombre || "").toLowerCase();
          const marca = String(it.CompatibilidadMarca || "").toLowerCase();
          const cat = String(it.NombreCategoria || "").toLowerCase();
          const id = String(it.IdItem || "");

          return (
            codigo === q ||
            codigo.includes(q) ||
            nombre.includes(q) ||
            marca.includes(q) ||
            cat.includes(q) ||
            id === q
          );
        });
      }

      return items;
    }

    // Caso B: No hay subcategoría seleccionada (subCategoriaId === null)
    // Si hay búsqueda activa por Omnibox, buscamos a nivel global en todo el catálogo
    if (q) {
      const allItems = catalogo.articulos || [];
      return allItems.filter((it) => {
        const codigo = String(it.CodigoUbicacion || "").trim().toLowerCase();

        // Si está activo el modo exclusivo por coordenada
        if (searchByCoordinateOnly) {
          if (!codigo) return false;
          return codigo === q || codigo.startsWith(q) || codigo.includes(q);
        }

        const nombre = String(it.Nombre || "").toLowerCase();
        const marca = String(it.CompatibilidadMarca || "").toLowerCase();
        const cat = String(it.NombreCategoria || "").toLowerCase();
        const id = String(it.IdItem || "");

        return (
          codigo === q ||
          codigo.includes(q) ||
          nombre.includes(q) ||
          marca.includes(q) ||
          cat.includes(q) ||
          id === q
        );
      });
    }

    // Caso C: Ni subcategoría ni búsqueda activa -> mostramos cuadros grandes de categorías
    return [];
  }, [
    catalogo.articulos,
    articulosEnMacroActiva,
    subCategoriaId,
    searchQuery,
    searchByCoordinateOnly,
    macroTab,
    autoBrandFilter,
    autoButtonsFilter,
    autoMechanismFilter,
    autoOnlyInStock,
    autoModelSearch,
  ]);

  // Nombre de la subcategoría activa para el encabezado
  const subCategoriaActivaNombre = useMemo(() => {
    if (subCategoriaId === "TODOS") return "Todos los Productos";
    if (!subCategoriaId) return "";
    const cat = catalogo.categorias.find((c) => String(c.IdCategoria) === String(subCategoriaId));
    return cat ? cat.NombreCategoria : "Productos";
  }, [subCategoriaId, catalogo.categorias]);

  return { macroTab, setMacroTab, subCategoriaId, setSubCategoriaId, autoBrandFilter, setAutoBrandFilter, autoButtonsFilter, setAutoButtonsFilter, autoMechanismFilter, setAutoMechanismFilter, autoOnlyInStock, setAutoOnlyInStock, autoModelSearch, setAutoModelSearch, searchQuery, setSearchQuery, searchByCoordinateOnly, setSearchByCoordinateOnly, searchInputRef, resetAutoFilters, handleMacroTabChange, handleSelectSubcategoria, categoriasPorMacro, articulosEnMacroActiva, articulosSubcategoriaAutomotriz, autoFilterOptions, articulosParaMostrar, subCategoriaActivaNombre };
}
