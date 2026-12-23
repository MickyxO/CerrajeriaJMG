import { useMemo, useState } from "react";
import { normalizeClasif } from "../utils/clasificacion";

/**
 * Fuente única de verdad para clasificar el estado de stock de un artículo:
 * solo productos físicos activos con AlertaStock activa.
 * Devuelve "AGOTADOS" (<= 0), "BAJO_STOCK" (> 0 y <= mínimo), "EN_STOCK" (> mínimo) o null.
 */
export function clasificarEstadoStock(item) {
  if (!item || !item.Activo || item.EsServicio || !item.AlertaStock) {
    return null;
  }
  const stock = Number(item.StockActual ?? 0);
  const minimo = Number(item.StockMinimo ?? 0);
  if (stock <= 0) return "AGOTADOS";
  if (stock <= minimo) return "BAJO_STOCK";
  return "EN_STOCK";
}

export function useItemsFiltros(items, categorias) {
  // Filtros de Items
  const [q, setQ] = useState("");
  const [soloPorCoordenada, setSoloPorCoordenada] = useState(false);
  const [selectedCategoria, setSelectedCategoria] = useState("TODAS");
  const [filtroStock, setFiltroStock] = useState("TODOS"); // TODOS | BAJO_STOCK | AGOTADOS | EN_STOCK
  const [filtroMacro, setFiltroMacro] = useState("TODAS"); // TODAS | Residencial | Automotriz | Accesorios | Servicios
  const [filtroEstado, setFiltroEstado] = useState("ACTIVOS"); // ACTIVOS | INACTIVOS | TODOS

  // Modal: Picker de Categorías (Cuadrícula con Buscador)
  const [showCatPickerModal, setShowCatPickerModal] = useState(false);
  const [catPickerSearch, setCatPickerSearch] = useState("");
  const [catPickerMacro, setCatPickerMacro] = useState("TODAS");


  // Mapa de categorías para acceso rápido (ID -> Nombre)
  const catMap = useMemo(() => {
    const map = new Map();
    categorias.forEach((c) => {
      const id = c.IdCategoria ?? c.id_categoria;
      map.set(String(id), c.NombreCategoria ?? c.nombre ?? "");
    });
    return map;
  }, [categorias]);

  // Mapa de categorías para clasificación (ID -> Clasificación)
  const catClasificacionMap = useMemo(() => {
    const map = new Map();
    categorias.forEach((c) => {
      const id = c.IdCategoria ?? c.id_categoria;
      map.set(String(id), normalizeClasif(c.Clasificacion ?? c.clasificacion));
    });
    return map;
  }, [categorias]);

  // Pre-calcular conteos por categoría, macro y estado
  const { countPorCategoria, countPorMacro, countPorEstado } = useMemo(() => {
    const catCounts = new Map();
    const macroCounts = {
      TODAS: 0,
      Residencial: 0,
      Automotriz: 0,
      Accesorios: 0,
      Servicios: 0,
    };
    const estadoCounts = {
      ACTIVOS: 0,
      INACTIVOS: 0,
      TODOS: 0,
    };

    items.forEach((it) => {
      const isActivo = Boolean(it.Activo);
      estadoCounts.TODOS++;
      if (isActivo) estadoCounts.ACTIVOS++;
      else estadoCounts.INACTIVOS++;

      // Conteo por categoría
      const catId = String(it.IdCategoria ?? "");
      catCounts.set(catId, (catCounts.get(catId) || 0) + 1);

      // Conteo por macro
      macroCounts.TODAS++;
      if (it.EsServicio) {
        macroCounts.Servicios++;
      } else {
        const catClasif = it.ClasificacionCategoria || catClasificacionMap.get(catId);
        const clasif = normalizeClasif(catClasif);
        if (clasif === "Residencial") macroCounts.Residencial++;
        else if (clasif === "Automotriz") macroCounts.Automotriz++;
        else if (clasif === "Accesorios") macroCounts.Accesorios++;
        else if (clasif === "Servicios") macroCounts.Servicios++;
      }
    });

    return {
      countPorCategoria: catCounts,
      countPorMacro: macroCounts,
      countPorEstado: estadoCounts,
    };
  }, [items, catClasificacionMap]);

  // Categorías filtradas para el modal picker
  const categoriasParaPicker = useMemo(() => {
    return categorias.filter((c) => {
      const name = (c.NombreCategoria ?? c.nombre ?? "").toLowerCase();
      const clasif = normalizeClasif(c.Clasificacion ?? c.clasificacion);
      const search = catPickerSearch.trim().toLowerCase();

      if (search) {
        const matchName = name.includes(search);
        const matchClasif = clasif.toLowerCase().includes(search);
        if (!matchName && !matchClasif) return false;
      }

      if (catPickerMacro !== "TODAS") {
        if (catPickerMacro === "Servicios" && clasif !== "Servicios") return false;
        if (catPickerMacro !== "Servicios" && clasif !== catPickerMacro) return false;
      }

      return true;
    });
  }, [categorias, catPickerSearch, catPickerMacro]);

  function handleSelectMacro(macro) {
    setFiltroMacro(macro);
    if (selectedCategoria !== "TODAS" && macro !== "TODAS") {
      const catClasif = catClasificacionMap.get(String(selectedCategoria));
      if (catClasif !== macro) {
        setSelectedCategoria("TODAS");
      }
    }
  }

  // Activar tarjeta KPI «Agotados» o «Bajo Stock» limpia los demás filtros para cuadrar con la tarjeta;
  // pulsarla otra vez solo quita el filtro de stock.
  function toggleFiltroStockDesdeKpi(tipoStock) {
    if (filtroStock === tipoStock) {
      setFiltroStock("TODOS");
      return;
    }
    setQ("");
    setSoloPorCoordenada(false);
    setSelectedCategoria("TODAS");
    setFiltroMacro("TODAS");
    setFiltroEstado("ACTIVOS");
    setFiltroStock(tipoStock);
  }

  // Items filtrados
  const itemsFiltrados = useMemo(() => {
    return items.filter((it) => {
      // Estado: Activo / Inactivo / Todos
      if (filtroEstado === "ACTIVOS" && !it.Activo) return false;
      if (filtroEstado === "INACTIVOS" && it.Activo) return false;

      // Filtro Macro: TODAS | Residencial | Automotriz | Accesorios | Servicios
      if (filtroMacro !== "TODAS") {
        if (filtroMacro === "Servicios") {
          const catClasif = it.ClasificacionCategoria || catClasificacionMap.get(String(it.IdCategoria));
          const clasif = normalizeClasif(catClasif);
          if (!it.EsServicio && clasif !== "Servicios") return false;
        } else {
          if (it.EsServicio) return false;
          const catClasif = it.ClasificacionCategoria || catClasificacionMap.get(String(it.IdCategoria));
          const clasif = normalizeClasif(catClasif);
          if (clasif !== filtroMacro) return false;
        }
      }

      // Categoría
      if (selectedCategoria !== "TODAS" && String(it.IdCategoria) !== String(selectedCategoria)) {
        return false;
      }

      // Stock: si el filtro no es TODOS, nunca salen servicios y usa la misma regla que las métricas
      if (filtroStock !== "TODOS") {
        if (it.EsServicio) return false;
        if (clasificarEstadoStock(it) !== filtroStock) return false;
      }

      // Búsqueda por texto (nombre, marca, ubicación, chip, código de barras, id)
      if (q.trim()) {
        const term = q.trim().toLowerCase();
        const ubi = (it.CodigoUbicacion ?? "").trim().toLowerCase();

        // Modo exclusivo por coordenada física
        if (soloPorCoordenada) {
          if (!ubi) return false;
          return ubi === term || ubi.startsWith(term) || ubi.includes(term);
        }

        const nombre = (it.Nombre ?? "").toLowerCase();
        const marca = (it.CompatibilidadMarca ?? "").toLowerCase();
        const chip = (it.TipoChip ?? "").toLowerCase();
        const codigoBarras = String(it.CodigoBarras ?? it.codigo_barras ?? "").toLowerCase();
        const idStr = String(it.IdItem ?? "");
        return (
          nombre.includes(term) ||
          marca.includes(term) ||
          ubi.includes(term) ||
          chip.includes(term) ||
          codigoBarras.includes(term) ||
          idStr === term
        );
      }

      return true;
    });
  }, [items, filtroEstado, filtroMacro, catClasificacionMap, selectedCategoria, filtroStock, q, soloPorCoordenada]);

  // Métricas del catálogo
  const metricas = useMemo(() => {
    const totalItems = items.length;
    let piezasFisicas = 0;
    let agotados = 0;
    let alertasStock = 0;
    let servicios = 0;

    items.forEach((it) => {
      if (it.EsServicio) {
        servicios++;
      } else {
        const stock = Number(it.StockActual ?? 0);
        if (stock < 9000) {
          piezasFisicas += stock;
        }
        const estadoStock = clasificarEstadoStock(it);
        if (estadoStock === "AGOTADOS") {
          agotados++;
        } else if (estadoStock === "BAJO_STOCK") {
          alertasStock++;
        }
      }
    });

    return { totalItems, piezasFisicas, agotados, alertasStock, servicios, totalCategorias: categorias.length };
  }, [items, categorias]);

  return {
    q,
    setQ,
    soloPorCoordenada,
    setSoloPorCoordenada,
    selectedCategoria,
    setSelectedCategoria,
    filtroStock,
    setFiltroStock,
    filtroMacro,
    setFiltroMacro,
    filtroEstado,
    setFiltroEstado,
    showCatPickerModal,
    setShowCatPickerModal,
    catPickerSearch,
    setCatPickerSearch,
    catPickerMacro,
    setCatPickerMacro,
    catMap,
    countPorCategoria,
    countPorMacro,
    countPorEstado,
    categoriasParaPicker,
    handleSelectMacro,
    toggleFiltroStockDesdeKpi,
    itemsFiltrados,
    metricas,
  };
}
