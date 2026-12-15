import { useCallback, useEffect, useMemo, useState } from "react";
import { itemsService } from "../../../services/items.service";
import { esUsuarioAdmin } from "../../../utils/anulacion";
import {
  FORMATOS_ETIQUETA,
  MAX_ETIQUETAS_IMPRESION,
  MODULO_MM,
  STORAGE_KEY_FORMATO,
  codificarCodigoBarras,
  normalizarTextoBusqueda,
} from "../../../utils/codigoBarras";
import { useImpresionEtiquetas } from "./useImpresionEtiquetas";

const TANDA_VISIBLE = 60;

function leerFormatoGuardado() {
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY_FORMATO);
    if (guardado && FORMATOS_ETIQUETA[guardado]) {
      return guardado;
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
  return "etiqueta_50x25";
}

function guardarFormato(formato) {
  try {
    window.localStorage.setItem(STORAGE_KEY_FORMATO, formato);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function extraerId(item) {
  return Number(item?.IdItem ?? item?.id_item ?? 0);
}

function extraerCodigo(item) {
  return String(item?.CodigoBarras ?? item?.codigo_barras ?? "").trim();
}

export function useCodigosEtiquetasModal({
  items = [],
  setItems,
  user,
  confirm,
  preselectedItemId = null,
  onClose,
}) {
  const esAdmin = esUsuarioAdmin(user);

  const [busqueda, setBusqueda] = useState("");
  const [filtroCodigo, setFiltroCodigo] = useState("TODOS"); // TODOS | CON_CODIGO | SIN_CODIGO
  const [limiteVisible, setLimiteVisible] = useState(TANDA_VISIBLE);

  const [seleccionIds, setSeleccionIds] = useState(() => {
    const preId = Number(preselectedItemId);
    return Number.isInteger(preId) && preId > 0 ? [preId] : [];
  });
  const [cantidadesPorId, setCantidadesPorId] = useState({});

  const [formato, setFormatoState] = useState(leerFormatoGuardado);
  const [mostrarPrecio, setMostrarPrecio] = useState(true);
  const [mostrarUbicacion, setMostrarUbicacion] = useState(true);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [resultadoMsg, setResultadoMsg] = useState(null);

  const { trabajoImpresion, imprimirEtiquetas } = useImpresionEtiquetas();

  const setFormato = useCallback((nuevoFormato) => {
    const valido = FORMATOS_ETIQUETA[nuevoFormato] ? nuevoFormato : "etiqueta_50x25";
    setFormatoState(valido);
    guardarFormato(valido);
  }, []);

  // Cerrar con Escape solo este modal (sin cerrar modales detrás, y respetando ConfirmModal encima)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape" || isGenerating) return;
      if (document.querySelector(".confirmModal")) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isGenerating, onClose]);

  // Productos físicos activos (el preseleccionado siempre aparece primero en la lista)
  const productosFisicosActivos = useMemo(() => {
    const lista = (items || []).filter((it) => it && it.Activo !== false && !it.EsServicio);
    const preId = Number(preselectedItemId);
    if (!Number.isInteger(preId) || preId <= 0) return lista;

    const idx = lista.findIndex((it) => extraerId(it) === preId);
    if (idx <= 0) return lista;

    return [lista[idx], ...lista.slice(0, idx), ...lista.slice(idx + 1)];
  }, [items, preselectedItemId]);

  // Resumen global de productos físicos activos
  const resumen = useMemo(() => {
    let conCodigo = 0;
    let sinCodigo = 0;
    for (const it of productosFisicosActivos) {
      if (extraerCodigo(it)) {
        conCodigo += 1;
      } else {
        sinCodigo += 1;
      }
    }
    return {
      total: productosFisicosActivos.length,
      conCodigo,
      sinCodigo,
    };
  }, [productosFisicosActivos]);

  // Filtrado por estado de código y buscador sin distinguir acentos
  const productosFiltrados = useMemo(() => {
    const q = normalizarTextoBusqueda(busqueda);
    return productosFisicosActivos.filter((it) => {
      const codigo = extraerCodigo(it);
      if (filtroCodigo === "CON_CODIGO" && !codigo) return false;
      if (filtroCodigo === "SIN_CODIGO" && codigo) return false;
      if (!q) return true;

      const nombre = normalizarTextoBusqueda(it.Nombre);
      const codNorm = normalizarTextoBusqueda(codigo);
      const ubicNorm = normalizarTextoBusqueda(it.CodigoUbicacion);
      return nombre.includes(q) || codNorm.includes(q) || ubicNorm.includes(q);
    });
  }, [productosFisicosActivos, filtroCodigo, busqueda]);

  const productosVisibles = useMemo(() => {
    return productosFiltrados.slice(0, limiteVisible);
  }, [productosFiltrados, limiteVisible]);

  const hayMasVisibles = productosFiltrados.length > productosVisibles.length;

  const mostrarMas = useCallback(() => {
    setLimiteVisible((prev) => prev + TANDA_VISIBLE);
  }, []);

  const handleBusquedaChange = useCallback((valor) => {
    setBusqueda(valor);
    setLimiteVisible(TANDA_VISIBLE);
  }, []);

  const handleFiltroCodigoChange = useCallback((valor) => {
    setFiltroCodigo(valor);
    setLimiteVisible(TANDA_VISIBLE);
  }, []);

  const formatoConfig = FORMATOS_ETIQUETA[formato] || FORMATOS_ETIQUETA.etiqueta_50x25;

  // Mapa rápido por IdItem y validación de codificación por producto
  const mapaProductos = useMemo(() => {
    const map = new Map();
    for (const it of productosFisicosActivos) {
      map.set(extraerId(it), it);
    }
    return map;
  }, [productosFisicosActivos]);

  const validacionPorId = useMemo(() => {
    const map = new Map();
    for (const it of productosFisicosActivos) {
      const id = extraerId(it);
      const codigo = extraerCodigo(it);
      if (!codigo) {
        map.set(id, null);
      } else {
        map.set(id, codificarCodigoBarras(codigo, formatoConfig.anchoImprimibleMm, MODULO_MM));
      }
    }
    return map;
  }, [productosFisicosActivos, formatoConfig.anchoImprimibleMm]);

  const seleccionSet = useMemo(() => new Set(seleccionIds), [seleccionIds]);

  const toggleSeleccion = useCallback((idRaw) => {
    const id = Number(idRaw);
    setSeleccionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const seleccionarVisibles = useCallback(() => {
    const visiblesIds = productosVisibles.map((it) => extraerId(it)).filter((id) => id > 0);
    setSeleccionIds((prev) => Array.from(new Set([...prev, ...visiblesIds])));
  }, [productosVisibles]);

  const limpiarSeleccion = useCallback(() => {
    setSeleccionIds([]);
  }, []);

  const obtenerCantidadInput = useCallback(
    (idRaw) => {
      const id = Number(idRaw);
      const val = cantidadesPorId[id];
      return val !== undefined ? val : "1";
    },
    [cantidadesPorId]
  );

  const obtenerCantidad = useCallback(
    (idRaw) => {
      const id = Number(idRaw);
      const val = cantidadesPorId[id];
      if (val === undefined) return 1;
      const parsed = parseInt(String(val).trim(), 10);
      if (!Number.isFinite(parsed) || parsed < 1) return 1;
      return Math.min(100, parsed);
    },
    [cantidadesPorId]
  );

  const cambiarCantidad = useCallback((idRaw, valorRaw) => {
    const id = Number(idRaw);
    setCantidadesPorId((prev) => ({ ...prev, [id]: String(valorRaw ?? "") }));
  }, []);

  const normalizarCantidad = useCallback((idRaw) => {
    const id = Number(idRaw);
    setCantidadesPorId((prev) => {
      const actual = prev[id];
      if (actual === undefined) return prev;
      const parsed = parseInt(String(actual).trim(), 10);
      const normalizada = Number.isFinite(parsed) ? Math.max(1, Math.min(100, parsed)) : 1;
      return { ...prev, [id]: String(normalizada) };
    });
  }, []);

  const igualarCantidadAStock = useCallback((item) => {
    const id = extraerId(item);
    const stock = Math.floor(Number(item?.StockActual || 0));
    if (id <= 0 || stock <= 0) return;
    const cantidad = Math.max(1, Math.min(100, stock));
    setCantidadesPorId((prev) => ({ ...prev, [id]: String(cantidad) }));
  }, []);

  // Análisis de seleccionados: sin código vs con código imprimibles vs con código no imprimible
  const seleccionadosDetalle = useMemo(() => {
    const sinCodigoIds = [];
    const paraImprimir = [];
    const bloqueados = [];
    let totalEtiquetas = 0;

    for (const id of seleccionIds) {
      const item = mapaProductos.get(id);
      if (!item) continue;
      const codigo = extraerCodigo(item);
      if (!codigo) {
        sinCodigoIds.push(id);
        continue;
      }

      const validacion = validacionPorId.get(id);
      if (!validacion || !validacion.ok) {
        bloqueados.push({
          item,
          mensaje: validacion?.mensaje || "No se puede dibujar este código de barras",
        });
        continue;
      }

      const cantidad = obtenerCantidad(id);
      paraImprimir.push({ item, cantidad });
      totalEtiquetas += cantidad;
    }

    return {
      sinCodigoIds,
      paraImprimir,
      bloqueados,
      totalEtiquetas,
    };
  }, [seleccionIds, mapaProductos, validacionPorId, obtenerCantidad]);

  const excedeMaximoImpresion = seleccionadosDetalle.totalEtiquetas > MAX_ETIQUETAS_IMPRESION;
  const haySeleccionBloqueada = seleccionadosDetalle.bloqueados.length > 0;
  const puedeImprimir =
    seleccionadosDetalle.paraImprimir.length > 0 &&
    seleccionadosDetalle.totalEtiquetas > 0 &&
    !excedeMaximoImpresion &&
    !haySeleccionBloqueada;

  // Producto para vista previa en vivo
  const itemPreview = useMemo(() => {
    for (const id of seleccionIds) {
      const it = mapaProductos.get(id);
      if (it && extraerCodigo(it)) return it;
    }
    return productosFisicosActivos.find((it) => Boolean(extraerCodigo(it))) || null;
  }, [seleccionIds, mapaProductos, productosFisicosActivos]);

  // Actualizar estado global `items` tras generar códigos sin recargar
  const aplicarCodigosGenerados = useCallback(
    (generados) => {
      if (!Array.isArray(generados) || generados.length === 0) return;
      const mapaNuevos = new Map();
      for (const g of generados) {
        mapaNuevos.set(Number(g.IdItem), g.CodigoBarras);
      }
      setItems?.((prev) =>
        (prev || []).map((it) => {
          const nuevo = mapaNuevos.get(extraerId(it));
          return nuevo ? { ...it, CodigoBarras: nuevo } : it;
        })
      );
    },
    [setItems]
  );

  const handleGenerarFaltantes = useCallback(async () => {
    if (!esAdmin || resumen.sinCodigo === 0 || isGenerating) return;
    setErrorMsg(null);
    setResultadoMsg(null);

    const ok = await confirm?.({
      title: "Generar códigos internos faltantes",
      message: `Se asignará un código de barras interno EAN-13 a los ${resumen.sinCodigo} productos físicos activos que aún no tienen código. Los códigos existentes no se modificarán.`,
      confirmText: `Generar ${resumen.sinCodigo}`,
      cancelText: "Cancelar",
      tone: "primary",
    });
    if (!ok) return;

    setIsGenerating(true);
    try {
      const res = await itemsService.generarCodigosBarras({ todos: true });
      const generados = Array.isArray(res?.generados) ? res.generados : [];
      const omitidos = Array.isArray(res?.omitidos) ? res.omitidos : [];
      aplicarCodigosGenerados(generados);
      setResultadoMsg(
        `Se generaron ${generados.length} códigos nuevos${omitidos.length > 0 ? ` (${omitidos.length} omitidos)` : ""}.`
      );
    } catch (err) {
      setErrorMsg(err?.message || "No se pudieron generar los códigos faltantes.");
    } finally {
      setIsGenerating(false);
    }
  }, [esAdmin, resumen.sinCodigo, isGenerating, confirm, aplicarCodigosGenerados]);

  const handleGenerarSeleccion = useCallback(async () => {
    const ids = seleccionadosDetalle.sinCodigoIds;
    if (ids.length === 0 || isGenerating) return;
    setErrorMsg(null);
    setResultadoMsg(null);

    if (ids.length > 1000) {
      setErrorMsg("Solo puedes generar hasta 1000 códigos por selección.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await itemsService.generarCodigosBarras({ idsItems: ids });
      const generados = Array.isArray(res?.generados) ? res.generados : [];
      const omitidos = Array.isArray(res?.omitidos) ? res.omitidos : [];
      aplicarCodigosGenerados(generados);
      setResultadoMsg(
        `Se generaron ${generados.length} códigos de la selección${omitidos.length > 0 ? ` (${omitidos.length} omitidos)` : ""}.`
      );
    } catch (err) {
      setErrorMsg(err?.message || "No se pudieron generar los códigos seleccionados.");
    } finally {
      setIsGenerating(false);
    }
  }, [seleccionadosDetalle.sinCodigoIds, isGenerating, aplicarCodigosGenerados]);

  const handleImprimir = useCallback(() => {
    if (!puedeImprimir) return;
    setErrorMsg(null);
    imprimirEtiquetas({
      itemsConCantidad: seleccionadosDetalle.paraImprimir,
      formato,
      mostrarPrecio,
      mostrarUbicacion,
    });
  }, [puedeImprimir, imprimirEtiquetas, seleccionadosDetalle.paraImprimir, formato, mostrarPrecio, mostrarUbicacion]);

  return {
    esAdmin,
    busqueda,
    handleBusquedaChange,
    filtroCodigo,
    handleFiltroCodigoChange,
    resumen,
    productosFiltrados,
    productosVisibles,
    hayMasVisibles,
    mostrarMas,
    seleccionIds,
    seleccionSet,
    toggleSeleccion,
    seleccionarVisibles,
    limpiarSeleccion,
    validacionPorId,
    obtenerCantidadInput,
    obtenerCantidad,
    cambiarCantidad,
    normalizarCantidad,
    igualarCantidadAStock,
    seleccionadosDetalle,
    excedeMaximoImpresion,
    haySeleccionBloqueada,
    puedeImprimir,
    formato,
    setFormato,
    mostrarPrecio,
    setMostrarPrecio,
    mostrarUbicacion,
    setMostrarUbicacion,
    itemPreview,
    isGenerating,
    errorMsg,
    resultadoMsg,
    trabajoImpresion,
    handleGenerarFaltantes,
    handleGenerarSeleccion,
    handleImprimir,
  };
}
