import { useMemo, useState } from "react";
import { normalizeClasif } from "../utils/clasificacion";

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

      // Stock
      if (!it.EsServicio) {
        const actual = Number(it.StockActual ?? 0);
        const minimo = Number(it.StockMinimo ?? 0);
        const cuentaStock = Boolean(it.AlertaStock);
        if (filtroStock === "AGOTADOS" && (!cuentaStock || actual > 0)) return false;
        if (filtroStock === "BAJO_STOCK" && (!cuentaStock || actual <= 0 || actual > minimo)) return false;
        if (filtroStock === "EN_STOCK" && (!cuentaStock || actual <= minimo)) return false;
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
        const min = Number(it.StockMinimo ?? 0);
        if (stock < 9000) {
          piezasFisicas += stock;
        }
        if (it.AlertaStock) {
          if (stock <= 0) {
            agotados++;
          } else if (stock > 0 && stock <= min) {
            alertasStock++;
          }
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
    itemsFiltrados,
    metricas,
  };
}
