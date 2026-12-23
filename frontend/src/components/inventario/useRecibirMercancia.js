import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { inventarioService } from "../../services/inventario.service";
import { itemsService } from "../../services/items.service";
import { categoriaService } from "../../services/categoria.service";
import { useLectorCodigoBarras } from "../../pages/pos/hooks/useLectorCodigoBarras";
import { useImpresionEtiquetas } from "../../pages/items/hooks/useImpresionEtiquetas";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import { round2 } from "../../utils/formato";
import {
  FORMATOS_ETIQUETA,
  MAX_ETIQUETAS_IMPRESION,
  MODULO_MM,
  codificarCodigoBarras,
  leerFormatoEtiquetaGuardado,
} from "../../utils/codigoBarras";
import { coincideArticulo, prepararConsulta } from "../../utils/busquedaPalabras";

const MAX_RESULTADOS_BUSQUEDA = 8;
const MAX_ETIQUETAS_POR_ENTRADA = 100; // límite interno de useImpresionEtiquetas por entrada

function esDispositivoTactil() {
  if (typeof window === "undefined") return false;
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}

function parseCantidadRenglon(cantidadInput) {
  const parsed = parseInt(String(cantidadInput ?? "").trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return parsed;
}

function parseCostoRenglon(costoInput, costoOriginal) {
  const texto = String(costoInput ?? "").trim();
  if (texto === "") return costoOriginal;
  const parsed = Number(texto);
  if (!Number.isFinite(parsed) || parsed < 0) return costoOriginal;
  return round2(parsed);
}

function formatearFechaCortaHoy() {
  return new Date().toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function useRecibirMercancia({
  isOpen,
  onClose,
  articulos = [],
  user,
  itemInicial = null,
  onEntradaRegistrada,
  onProductoCreado,
}) {
  const searchInputRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const categoriasCargadasRef = useRef(false);
  const idsProductosCreadosRef = useRef(new Set());

  const [busqueda, setBusqueda] = useState("");
  const [renglones, setRenglones] = useState([]);
  const [ultimoEscaneadoId, setUltimoEscaneadoId] = useState(null);
  const [resaltadoId, setResaltadoId] = useState(null);
  const [avisoEscaneo, setAvisoEscaneo] = useState(null);
  const [nota, setNota] = useState("");
  const [imprimirAlRegistrar, setImprimirAlRegistrar] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorServidor, setErrorServidor] = useState("");
  const [resultado, setResultado] = useState(null);
  const [showNuevoProductoModal, setShowNuevoProductoModal] = useState(false);
  const [codigoNuevoProducto, setCodigoNuevoProducto] = useState("");
  const [categorias, setCategorias] = useState([]);
  const [cargandoCategorias, setCargandoCategorias] = useState(false);

  const { confirm, modal: confirmModal } = useConfirmModal();
  const { trabajoImpresion, imprimirEtiquetas } = useImpresionEtiquetas();

  const fechaHoy = useMemo(() => formatearFechaCortaHoy(), []);

  const enfocarBuscadorSiNoEsTactil = useCallback(() => {
    if (esDispositivoTactil()) return;
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }, []);

  const reiniciarEstado = useCallback(() => {
    setBusqueda("");
    setRenglones([]);
    setUltimoEscaneadoId(null);
    setResaltadoId(null);
    setAvisoEscaneo(null);
    setNota("");
    setImprimirAlRegistrar(true);
    setIsSaving(false);
    setErrorServidor("");
    setResultado(null);
    setShowNuevoProductoModal(false);
    setCodigoNuevoProducto("");
    setCategorias([]);
    setCargandoCategorias(false);
    categoriasCargadasRef.current = false;
    idsProductosCreadosRef.current = new Set();
  }, []);

  // Bloquear scroll del body mientras la pantalla está abierta y restaurar al cerrar/desmontar
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const activarResaltado = useCallback((idItem) => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    setResaltadoId(idItem);
    highlightTimerRef.current = setTimeout(() => {
      setResaltadoId(null);
    }, 1000);
  }, []);

  const agregarProducto = useCallback(
    (item) => {
      if (!item) return;
      const idItem = Number(item.IdItem ?? item.id_item);
      if (!Number.isInteger(idItem) || idItem <= 0) return;

      setAvisoEscaneo(null);
      setErrorServidor("");

      setRenglones((prev) => {
        const existe = prev.find((r) => r.idItem === idItem);
        if (existe) {
          const nuevaCantidad = parseCantidadRenglon(existe.cantidadInput) + 1;
          activarResaltado(idItem);
          return prev.map((r) =>
            r.idItem === idItem ? { ...r, cantidadInput: String(nuevaCantidad) } : r
          );
        }

        const costoOriginal = round2(Number(item.CostoReferencia ?? 0) || 0);
        const stockAnterior = Number(item.StockActual ?? 0) || 0;
        const nuevoRenglon = {
          idItem,
          item,
          cantidadInput: "1",
          costoInput: costoOriginal.toFixed(2),
          costoOriginal,
          stockAnterior,
        };
        return [nuevoRenglon, ...prev];
      });

      setUltimoEscaneadoId(idItem);
    },
    [activarResaltado]
  );

  // Al abrir el modal: reiniciar estado, precargar itemInicial si viene y enfocar buscador en equipos no táctiles
  useEffect(() => {
    if (!isOpen) return;
    reiniciarEstado();
    if (itemInicial && !itemInicial.EsServicio && itemInicial.Activo !== false) {
      agregarProducto(itemInicial);
    }
    enfocarBuscadorSiNoEsTactil();
  }, [isOpen, itemInicial, reiniciarEstado, agregarProducto, enfocarBuscadorSiNoEsTactil]);

  const handleCodigoDetectado = useCallback(
    async (codigoRaw) => {
      const codigo = String(codigoRaw ?? "").trim();
      if (!codigo) return;

      setAvisoEscaneo(null);

      // 1) Buscar en articulos en memoria
      let encontrado = (articulos || []).find(
        (a) => a?.CodigoBarras && String(a.CodigoBarras).trim().toLowerCase() === codigo.toLowerCase()
      );

      // 2) Si no está en memoria, consultar el servidor
      if (!encontrado) {
        try {
          encontrado = await itemsService.getItemPorCodigo(codigo);
        } catch {
          encontrado = null;
        }
      }

      if (!encontrado) {
        setAvisoEscaneo({
          tipo: "no-encontrado",
          texto: `El código ${codigo} no existe en el catálogo.`,
          codigo,
        });
        return;
      }

      if (encontrado.EsServicio) {
        setAvisoEscaneo(`«${encontrado.Nombre}» es un servicio y no lleva existencias.`);
        return;
      }

      if (encontrado.Activo === false) {
        setAvisoEscaneo(`«${encontrado.Nombre}» está desactivado.`);
        return;
      }

      agregarProducto(encontrado);
    },
    [articulos, agregarProducto]
  );

  useLectorCodigoBarras({
    activo: Boolean(isOpen && !resultado && !showNuevoProductoModal),
    searchInputRef,
    onCodigoDetectado: handleCodigoDetectado,
    onLimpiarBuscador: () => setBusqueda(""),
  });

  const abrirNuevoProductoModal = useCallback(
    async (codigo) => {
      if (cargandoCategorias) return;
      setErrorServidor("");

      if (!categoriasCargadasRef.current) {
        setCargandoCategorias(true);
        try {
          const data = await categoriaService.getCategorias();
          setCategorias(Array.isArray(data) ? data : []);
          categoriasCargadasRef.current = true;
        } catch (err) {
          setErrorServidor(err?.message || "No se pudieron cargar las categorías.");
          return;
        } finally {
          setCargandoCategorias(false);
        }
      }

      searchInputRef.current?.blur();
      setBusqueda("");
      setCodigoNuevoProducto(String(codigo ?? "").trim());
      setShowNuevoProductoModal(true);
    },
    [cargandoCategorias]
  );

  const cerrarNuevoProductoModal = useCallback(() => {
    setShowNuevoProductoModal(false);
    enfocarBuscadorSiNoEsTactil();
  }, [enfocarBuscadorSiNoEsTactil]);

  const handleRecibirExistente = useCallback(
    (item) => {
      setShowNuevoProductoModal(false);
      if (item && !item.EsServicio) {
        agregarProducto(item);
      }
      enfocarBuscadorSiNoEsTactil();
    },
    [agregarProducto, enfocarBuscadorSiNoEsTactil]
  );

  const handleProductoCreado = useCallback(
    async (id) => {
      setAvisoEscaneo(null);
      onProductoCreado?.();

      const idNum = Number(id);
      if (!Number.isInteger(idNum) || idNum <= 0) return;
      if (idsProductosCreadosRef.current.has(idNum)) return;
      idsProductosCreadosRef.current.add(idNum);

      try {
        const nuevoItem = await itemsService.getItemPorId(idNum);
        if (!nuevoItem) return;
        if (nuevoItem.EsServicio) {
          setAvisoEscaneo(`«${nuevoItem.Nombre}» es un servicio y no lleva existencias.`);
          return;
        }
        agregarProducto(nuevoItem);
      } catch (err) {
        idsProductosCreadosRef.current.delete(idNum);
        setErrorServidor(
          err?.message || "El producto se guardó, pero no se pudo agregar a la recepción."
        );
      }
    },
    [agregarProducto, onProductoCreado]
  );

  // Resultados de búsqueda manual (máx. 8, solo físicos activos)
  const resultadosBusqueda = useMemo(() => {
    const consulta = prepararConsulta(busqueda);
    if (consulta.vacia || consulta.palabras.length === 0) return [];

    const coincidencias = [];
    for (const item of articulos || []) {
      if (!item || item.EsServicio || item.Activo === false) continue;
      if (coincideArticulo(item, consulta)) {
        coincidencias.push(item);
        if (coincidencias.length >= MAX_RESULTADOS_BUSQUEDA) break;
      }
    }
    return coincidencias;
  }, [articulos, busqueda]);

  const handleSeleccionarResultado = useCallback(
    (item) => {
      if (showNuevoProductoModal) return;
      agregarProducto(item);
      setBusqueda("");
      enfocarBuscadorSiNoEsTactil();
    },
    [showNuevoProductoModal, agregarProducto, enfocarBuscadorSiNoEsTactil]
  );

  const handleKeyDownBuscador = useCallback(
    (e) => {
      if (showNuevoProductoModal) {
        e.preventDefault();
        return;
      }
      const texto = busqueda.trim();
      if (e.key === "Enter" && texto !== "") {
        e.preventDefault();
        if (resultadosBusqueda.length === 1) {
          handleSeleccionarResultado(resultadosBusqueda[0]);
          return;
        }
        const textoLower = texto.toLowerCase();
        const exacto = (articulos || []).find(
          (item) =>
            item &&
            !item.EsServicio &&
            item.Activo !== false &&
            String(item.CodigoBarras ?? "").trim().toLowerCase() === textoLower
        );
        if (exacto) {
          handleSeleccionarResultado(exacto);
        }
      }
    },
    [showNuevoProductoModal, busqueda, resultadosBusqueda, articulos, handleSeleccionarResultado]
  );

  // Fuente única de verdad para cantidades, costos, stock final y totales
  const renglonesCalculados = useMemo(() => {
    return renglones.map((r) => {
      const cantidad = parseCantidadRenglon(r.cantidadInput);
      const costo = parseCostoRenglon(r.costoInput, r.costoOriginal);
      const stockFinal = r.stockAnterior + cantidad;
      return {
        ...r,
        cantidad,
        costo,
        stockFinal,
      };
    });
  }, [renglones]);

  const totales = useMemo(() => {
    let totalPiezas = 0;
    let costoTotal = 0;
    for (const r of renglonesCalculados) {
      totalPiezas += r.cantidad;
      costoTotal += r.costo * r.cantidad;
    }
    return {
      totalProductos: renglonesCalculados.length,
      totalPiezas,
      costoTotal: round2(costoTotal),
    };
  }, [renglonesCalculados]);

  const ultimoEscaneado = useMemo(() => {
    if (renglonesCalculados.length === 0) return null;
    if (ultimoEscaneadoId != null) {
      const encontrado = renglonesCalculados.find((r) => r.idItem === ultimoEscaneadoId);
      if (encontrado) return encontrado;
    }
    return renglonesCalculados[0];
  }, [renglonesCalculados, ultimoEscaneadoId]);

  // Edición de renglones
  const cambiarCantidadInput = useCallback((idItem, valor) => {
    setRenglones((prev) =>
      prev.map((r) => (r.idItem === idItem ? { ...r, cantidadInput: String(valor ?? "") } : r))
    );
  }, []);

  const normalizarCantidadInput = useCallback((idItem) => {
    setRenglones((prev) =>
      prev.map((r) => {
        if (r.idItem !== idItem) return r;
        const n = parseCantidadRenglon(r.cantidadInput);
        return { ...r, cantidadInput: String(n) };
      })
    );
  }, []);

  const incrementarCantidad = useCallback((idItem, delta) => {
    setRenglones((prev) =>
      prev.map((r) => {
        if (r.idItem !== idItem) return r;
        const actual = parseCantidadRenglon(r.cantidadInput);
        const siguiente = Math.max(1, actual + delta);
        return { ...r, cantidadInput: String(siguiente) };
      })
    );
  }, []);

  const cambiarCostoInput = useCallback((idItem, valor) => {
    setRenglones((prev) =>
      prev.map((r) => (r.idItem === idItem ? { ...r, costoInput: String(valor ?? "") } : r))
    );
  }, []);

  const normalizarCostoInput = useCallback((idItem) => {
    setRenglones((prev) =>
      prev.map((r) => {
        if (r.idItem !== idItem) return r;
        const costo = parseCostoRenglon(r.costoInput, r.costoOriginal);
        return { ...r, costoInput: costo.toFixed(2) };
      })
    );
  }, []);

  const quitarRenglon = useCallback((idItem) => {
    setRenglones((prev) => prev.filter((r) => r.idItem !== idItem));
  }, []);

  // Cierre con confirmación si hay renglones sin registrar
  const intentarCerrar = useCallback(async () => {
    if (isSaving) return;
    if (renglones.length > 0 && !resultado) {
      const ok = await confirm({
        title: "Salir sin registrar",
        message: "¿Salir sin registrar la entrada? Se perderán los productos escaneados.",
        confirmText: "Salir",
        cancelText: "Seguir editando",
        tone: "danger",
      });
      if (!ok) return;
    }
    onClose?.();
  }, [isSaving, renglones.length, resultado, confirm, onClose]);

  // Escape cierra el modal (respetando ConfirmModal encima)
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key !== "Escape" || isSaving || showNuevoProductoModal) return;
      if (document.querySelector(".confirmModal")) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      intentarCerrar();
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen, isSaving, showNuevoProductoModal, intentarCerrar]);

  const handleRegistrar = useCallback(async () => {
    if (isSaving || renglonesCalculados.length === 0) return;
    setErrorServidor("");
    setIsSaving(true);

    try {
      const lineasPayload = renglonesCalculados.map((r) => {
        const linea = {
          idItem: r.idItem,
          cantidad: r.cantidad,
        };
        if (round2(r.costo) !== round2(r.costoOriginal)) {
          linea.costo = round2(r.costo);
        }
        return linea;
      });

      const idUsuario = user?.IdUsuario ?? user?.id_usuario ?? 1;
      const respuesta = await inventarioService.registrarEntrada({
        lineas: lineasPayload,
        idUsuario,
        nota: nota.trim(),
      });

      const result = respuesta?.result || respuesta || { lineas: [], totalPiezas: totales.totalPiezas };
      onEntradaRegistrada?.(result);

      let productosOmitidos = 0;
      let etiquetasTruncadas = false;

      if (imprimirAlRegistrar) {
        const formato = leerFormatoEtiquetaGuardado();
        const formatoConfig = FORMATOS_ETIQUETA[formato] || FORMATOS_ETIQUETA.etiqueta_50x25;
        const mapaResult = new Map();
        for (const lr of result?.lineas || []) {
          mapaResult.set(Number(lr.IdItem), lr);
        }

        const itemsConCantidad = [];
        let acumuladas = 0;

        for (const r of renglonesCalculados) {
          const lr = mapaResult.get(r.idItem);
          const itemActualizado = {
            ...r.item,
            StockActual: lr?.StockActual ?? r.stockFinal,
            CostoReferencia: lr?.CostoNuevo ?? r.costo,
          };

          const codigo = String(itemActualizado.CodigoBarras ?? "").trim();
          const validacion = codificarCodigoBarras(
            codigo,
            formatoConfig.anchoImprimibleMm,
            MODULO_MM
          );
          if (!validacion.ok) {
            productosOmitidos += 1;
            continue;
          }

          let restante = r.cantidad;
          if (acumuladas + restante > MAX_ETIQUETAS_IMPRESION) {
            restante = Math.max(0, MAX_ETIQUETAS_IMPRESION - acumuladas);
            etiquetasTruncadas = true;
          }

          while (restante > 0) {
            const tanda = Math.min(MAX_ETIQUETAS_POR_ENTRADA, restante);
            itemsConCantidad.push({ item: itemActualizado, cantidad: tanda });
            acumuladas += tanda;
            restante -= tanda;
          }
        }

        if (itemsConCantidad.length > 0) {
          imprimirEtiquetas({
            itemsConCantidad,
            formato,
            mostrarPrecio: true,
            mostrarUbicacion: true,
          });
        }
      }

      setResultado({
        totalProductos: renglonesCalculados.length,
        totalPiezas: result?.totalPiezas ?? totales.totalPiezas,
        productosOmitidos,
        etiquetasTruncadas,
      });
    } catch (err) {
      setErrorServidor(err?.message || "No se pudo registrar la entrada de mercancía.");
    } finally {
      setIsSaving(false);
    }
  }, [
    isSaving,
    renglonesCalculados,
    user,
    nota,
    totales.totalPiezas,
    onEntradaRegistrada,
    imprimirAlRegistrar,
    imprimirEtiquetas,
  ]);

  const handleNuevaEntrada = useCallback(() => {
    reiniciarEstado();
    enfocarBuscadorSiNoEsTactil();
  }, [reiniciarEstado, enfocarBuscadorSiNoEsTactil]);

  return {
    searchInputRef,
    fechaHoy,
    busqueda,
    setBusqueda,
    resultadosBusqueda,
    handleSeleccionarResultado,
    handleKeyDownBuscador,
    renglonesCalculados,
    totales,
    ultimoEscaneado,
    resaltadoId,
    avisoEscaneo,
    limpiarAvisoEscaneo: () => setAvisoEscaneo(null),
    cambiarCantidadInput,
    normalizarCantidadInput,
    incrementarCantidad,
    cambiarCostoInput,
    normalizarCostoInput,
    quitarRenglon,
    nota,
    setNota,
    imprimirAlRegistrar,
    setImprimirAlRegistrar,
    isSaving,
    errorServidor,
    resultado,
    handleRegistrar,
    handleNuevaEntrada,
    intentarCerrar,
    confirmModal,
    trabajoImpresion,
    showNuevoProductoModal,
    codigoNuevoProducto,
    categorias,
    cargandoCategorias,
    abrirNuevoProductoModal,
    cerrarNuevoProductoModal,
    handleProductoCreado,
    handleRecibirExistente,
  };
}
