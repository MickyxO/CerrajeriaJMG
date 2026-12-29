import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { comprasService } from "../../services/compras.service";
import { inventarioService } from "../../services/inventario.service";
import { itemsService } from "../../services/items.service";
import { categoriaService } from "../../services/categoria.service";
import { useLectorCodigoBarras } from "../../pages/pos/hooks/useLectorCodigoBarras";
import { useImpresionEtiquetas } from "../../pages/items/hooks/useImpresionEtiquetas";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import { useDatosAgenda } from "../../hooks/useDatosAgenda";
import { esDispositivoTactil } from "../../utils/dispositivo";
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
const TIMEOUT_CARGA_COMPRAS_MS = 5000;

function obtenerNombresUnicos(nombres) {
  const resultado = [];
  const vistos = new Set();
  for (const nombre of nombres || []) {
    const limpio = String(nombre ?? "").trim();
    if (!limpio) continue;
    const clave = limpio.replace(/\s+/g, " ").toLowerCase();
    if (!vistos.has(clave)) {
      vistos.add(clave);
      resultado.push(limpio);
    }
  }
  return resultado;
}

function agruparComprasCompradas(compras) {
  const mapa = new Map();
  for (const compra of compras || []) {
    if (!compra || compra.Estado !== "COMPRADO" || compra.IdItem == null) continue;
    const idItem = Number(compra.IdItem);
    const idCompra = Number(compra.IdCompra);
    if (!Number.isInteger(idItem) || idItem <= 0) continue;
    if (!Number.isInteger(idCompra) || idCompra <= 0) continue;

    const cantidad = Math.max(1, Math.trunc(Number(compra.Cantidad) || 1));
    const clienteLimpio = typeof compra.Cliente === "string" ? compra.Cliente.trim() : "";

    let grupo = mapa.get(idItem);
    if (!grupo) {
      grupo = {
        cantidad: 0,
        idsCompra: [],
        idsVistos: new Set(),
        clientes: [],
        clientesVistos: new Set(),
      };
      mapa.set(idItem, grupo);
    }

    if (!grupo.idsVistos.has(idCompra)) {
      grupo.idsVistos.add(idCompra);
      grupo.idsCompra.push(idCompra);
      grupo.cantidad += cantidad;
    }

    if (clienteLimpio) {
      const clave = clienteLimpio.replace(/\s+/g, " ").toLowerCase();
      if (!grupo.clientesVistos.has(clave)) {
        grupo.clientesVistos.add(clave);
        grupo.clientes.push(clienteLimpio);
      }
    }
  }

  const resultado = new Map();
  for (const [idItem, grupo] of mapa.entries()) {
    resultado.set(idItem, {
      cantidad: grupo.cantidad,
      idsCompra: grupo.idsCompra,
      clientes: grupo.clientes,
    });
  }
  return resultado;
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
  comprasIniciales = null,
  onEntradaRegistrada,
  onProductoCreado,
}) {
  const searchInputRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const categoriasCargadasRef = useRef(false);
  const idsProductosCreadosRef = useRef(new Set());
  const renglonesRef = useRef([]);
  const comprasAbortRef = useRef(null);
  const comprasTimeoutRef = useRef(null);

  const [busqueda, setBusqueda] = useState("");
  const [renglones, setRenglones] = useState([]);
  const [comprasPorItem, setComprasPorItem] = useState(() => new Map());
  const [comprasDesmarcadas, setComprasDesmarcadas] = useState(() => new Set());
  const [cargandoCompras, setCargandoCompras] = useState(false);
  const [esperandoComprasIniciales, setEsperandoComprasIniciales] = useState(false);
  const [errorCompras, setErrorCompras] = useState(false);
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
  const { recargar: recargarAgenda } = useDatosAgenda();
  const { trabajoImpresion, imprimirEtiquetas } = useImpresionEtiquetas();

  const fechaHoy = useMemo(() => formatearFechaCortaHoy(), []);

  const enfocarBuscadorSiNoEsTactil = useCallback(() => {
    if (esDispositivoTactil()) return;
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }, []);

  const actualizarRenglones = useCallback((actualizador) => {
    const siguiente =
      typeof actualizador === "function"
        ? actualizador(renglonesRef.current)
        : actualizador;
    renglonesRef.current = siguiente;
    setRenglones(siguiente);
  }, []);

  const cancelarCargaCompras = useCallback(() => {
    if (comprasAbortRef.current) {
      comprasAbortRef.current.abort();
      comprasAbortRef.current = null;
    }
    if (comprasTimeoutRef.current) {
      clearTimeout(comprasTimeoutRef.current);
      comprasTimeoutRef.current = null;
    }
    setCargandoCompras(false);
    setEsperandoComprasIniciales(false);
  }, []);

  const cargarComprasCompradas = useCallback(async ({ esPrimeraCarga = false } = {}) => {
    if (comprasAbortRef.current) {
      comprasAbortRef.current.abort();
    }
    if (comprasTimeoutRef.current) {
      clearTimeout(comprasTimeoutRef.current);
      comprasTimeoutRef.current = null;
    }

    const controller = new AbortController();
    comprasAbortRef.current = controller;
    setCargandoCompras(true);

    if (esPrimeraCarga) {
      setEsperandoComprasIniciales(true);
      setErrorCompras(false);
      comprasTimeoutRef.current = setTimeout(() => {
        if (comprasAbortRef.current === controller) {
          setEsperandoComprasIniciales(false);
        }
        comprasTimeoutRef.current = null;
      }, TIMEOUT_CARGA_COMPRAS_MS);
    }

    try {
      const data = await comprasService.listar({ signal: controller.signal });
      if (controller.signal.aborted || comprasAbortRef.current !== controller) return;
      setComprasPorItem(agruparComprasCompradas(data?.compras));
      setErrorCompras(false);
    } catch (err) {
      if (
        err?.name === "AbortError" ||
        controller.signal.aborted ||
        comprasAbortRef.current !== controller
      ) {
        return;
      }
      setErrorCompras(true);
    } finally {
      if (!controller.signal.aborted && comprasAbortRef.current === controller) {
        if (comprasTimeoutRef.current) {
          clearTimeout(comprasTimeoutRef.current);
          comprasTimeoutRef.current = null;
        }
        setCargandoCompras(false);
        if (esPrimeraCarga) {
          setEsperandoComprasIniciales(false);
        }
      }
    }
  }, []);

  const reintentarCargarCompras = useCallback(() => {
    cargarComprasCompradas({ esPrimeraCarga: false });
  }, [cargarComprasCompradas]);

  const reiniciarEstado = useCallback(() => {
    cancelarCargaCompras();
    setBusqueda("");
    actualizarRenglones([]);
    setComprasPorItem(new Map());
    setComprasDesmarcadas(new Set());
    setErrorCompras(false);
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
  }, [actualizarRenglones, cancelarCargaCompras]);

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
      if (!item) return { yaEnCompras: false };
      const idItem = Number(item.IdItem ?? item.id_item);
      if (!Number.isInteger(idItem) || idItem <= 0) return { yaEnCompras: false };

      setErrorServidor("");

      const prev = renglonesRef.current;
      const existe = prev.find((r) => r.idItem === idItem);
      if (existe && Array.isArray(existe.idsCompra) && existe.idsCompra.length > 0) {
        const cantidadActual = parseCantidadRenglon(existe.cantidadInput);
        const texto = `${existe.item.Nombre} ya está en la entrada con ${cantidadActual}. Cambia la cantidad si llegaron más.`;
        activarResaltado(idItem);
        setAvisoEscaneo(texto);
        setUltimoEscaneadoId(idItem);
        return { yaEnCompras: true, texto };
      }

      setAvisoEscaneo(null);

      if (existe) {
        const nuevaCantidad = parseCantidadRenglon(existe.cantidadInput) + 1;
        activarResaltado(idItem);
        actualizarRenglones(
          prev.map((r) =>
            r.idItem === idItem ? { ...r, cantidadInput: String(nuevaCantidad) } : r
          )
        );
      } else {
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
        actualizarRenglones([nuevoRenglon, ...prev]);
      }

      setUltimoEscaneadoId(idItem);
      return { yaEnCompras: false };
    },
    [activarResaltado, actualizarRenglones]
  );

  // Al abrir el modal: reiniciar estado, precargar comprasIniciales o itemInicial y enfocar buscador en equipos no táctiles
  useEffect(() => {
    if (!isOpen) return undefined;
    reiniciarEstado();
    if (Array.isArray(comprasIniciales) && comprasIniciales.length > 0) {
      const iniciales = [];
      for (const entrada of comprasIniciales) {
        const item = entrada?.item;
        if (!item || item.EsServicio || item.Activo === false) continue;
        const idItem = Number(item.IdItem ?? item.id_item);
        if (!Number.isInteger(idItem) || idItem <= 0) continue;
        const cantidad = Math.max(1, Math.trunc(Number(entrada.cantidad) || 1));
        const costoOriginal = round2(Number(item.CostoReferencia ?? 0) || 0);
        const stockAnterior = Number(item.StockActual ?? 0) || 0;
        iniciales.push({
          idItem,
          item,
          cantidadInput: String(cantidad),
          costoInput: costoOriginal.toFixed(2),
          costoOriginal,
          stockAnterior,
          cantidadComprada: cantidad,
          idsCompra: Array.isArray(entrada.idsCompra) ? [...entrada.idsCompra] : [],
          clientes: Array.isArray(entrada.clientes) ? [...entrada.clientes] : [],
        });
      }
      if (iniciales.length > 0) {
        actualizarRenglones(iniciales);
      }
    } else if (itemInicial && !itemInicial.EsServicio && itemInicial.Activo !== false) {
      agregarProducto(itemInicial);
    }
    cargarComprasCompradas({ esPrimeraCarga: true });
    enfocarBuscadorSiNoEsTactil();
    return () => {
      cancelarCargaCompras();
    };
  }, [
    isOpen,
    itemInicial,
    comprasIniciales,
    reiniciarEstado,
    actualizarRenglones,
    agregarProducto,
    cargarComprasCompradas,
    cancelarCargaCompras,
    enfocarBuscadorSiNoEsTactil,
  ]);

  const handleCodigoDetectado = useCallback(
    async (codigoRaw) => {
      const codigo = String(codigoRaw ?? "").trim();
      if (!codigo) return null;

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
        return { tipo: "error", texto: `El código ${codigo} no está en el catálogo. Cierra la cámara para registrarlo.` };
      }

      if (encontrado.EsServicio) {
        setAvisoEscaneo(`«${encontrado.Nombre}» es un servicio y no lleva existencias.`);
        return { tipo: "error", texto: `«${encontrado.Nombre}» es un servicio y no lleva existencias.` };
      }

      if (encontrado.Activo === false) {
        setAvisoEscaneo(`«${encontrado.Nombre}» está desactivado.`);
        return { tipo: "error", texto: `«${encontrado.Nombre}» está desactivado.` };
      }

      const resAgregar = agregarProducto(encontrado);
      if (resAgregar?.yaEnCompras) {
        return { tipo: "ok", texto: resAgregar.texto };
      }
      return { tipo: "ok", texto: `+1 pieza: ${encontrado.Nombre}` };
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

  // Fuente única de verdad para cantidades, costos, stock final, relación con Comprado y totales
  const renglonesCalculados = useMemo(() => {
    return renglones.map((r) => {
      const cantidad = parseCantidadRenglon(r.cantidadInput);
      const costo = parseCostoRenglon(r.costoInput, r.costoOriginal);
      const stockFinal = r.stockAnterior + cantidad;
      const esCompraInicial = Array.isArray(r.idsCompra) && r.idsCompra.length > 0;
      const compraLigada = !esCompraInicial ? comprasPorItem.get(r.idItem) || null : null;
      const incluirCompraLigada = Boolean(compraLigada) && !comprasDesmarcadas.has(r.idItem);

      let idsCompraEfectivos = [];
      let clientesAviso = [];
      let cantidadCompradaAviso = null;

      if (esCompraInicial) {
        idsCompraEfectivos = r.idsCompra;
        clientesAviso = obtenerNombresUnicos(r.clientes);
        cantidadCompradaAviso = r.cantidadComprada ?? null;
      } else if (compraLigada && incluirCompraLigada) {
        idsCompraEfectivos = compraLigada.idsCompra;
        clientesAviso = compraLigada.clientes;
        cantidadCompradaAviso = compraLigada.cantidad;
      }

      return {
        ...r,
        cantidad,
        costo,
        stockFinal,
        compraLigada,
        incluirCompraLigada,
        idsCompraEfectivos,
        clientesAviso,
        cantidadCompradaAviso,
      };
    });
  }, [renglones, comprasPorItem, comprasDesmarcadas]);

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

  const hayComprasEnEntrada = useMemo(
    () =>
      renglonesCalculados.some(
        (r) => Array.isArray(r.idsCompra) && r.idsCompra.length > 0
      ),
    [renglonesCalculados]
  );

  // Edición de renglones
  const cambiarCantidadInput = useCallback(
    (idItem, valor) => {
      actualizarRenglones((prev) =>
        prev.map((r) => (r.idItem === idItem ? { ...r, cantidadInput: String(valor ?? "") } : r))
      );
    },
    [actualizarRenglones]
  );

  const normalizarCantidadInput = useCallback(
    (idItem) => {
      actualizarRenglones((prev) =>
        prev.map((r) => {
          if (r.idItem !== idItem) return r;
          const n = parseCantidadRenglon(r.cantidadInput);
          return { ...r, cantidadInput: String(n) };
        })
      );
    },
    [actualizarRenglones]
  );

  const incrementarCantidad = useCallback(
    (idItem, delta) => {
      actualizarRenglones((prev) =>
        prev.map((r) => {
          if (r.idItem !== idItem) return r;
          const actual = parseCantidadRenglon(r.cantidadInput);
          const siguiente = Math.max(1, actual + delta);
          return { ...r, cantidadInput: String(siguiente) };
        })
      );
    },
    [actualizarRenglones]
  );

  const cambiarCostoInput = useCallback(
    (idItem, valor) => {
      actualizarRenglones((prev) =>
        prev.map((r) => (r.idItem === idItem ? { ...r, costoInput: String(valor ?? "") } : r))
      );
    },
    [actualizarRenglones]
  );

  const normalizarCostoInput = useCallback(
    (idItem) => {
      actualizarRenglones((prev) =>
        prev.map((r) => {
          if (r.idItem !== idItem) return r;
          const costo = parseCostoRenglon(r.costoInput, r.costoOriginal);
          return { ...r, costoInput: costo.toFixed(2) };
        })
      );
    },
    [actualizarRenglones]
  );

  const cambiarIncluirCompraLigada = useCallback((idItem, incluir) => {
    setComprasDesmarcadas((prev) => {
      const siguiente = new Set(prev);
      if (incluir) {
        siguiente.delete(idItem);
      } else {
        siguiente.add(idItem);
      }
      return siguiente;
    });
  }, []);

  const quitarRenglon = useCallback(
    (idItem) => {
      actualizarRenglones((prev) => prev.filter((r) => r.idItem !== idItem));
      setComprasDesmarcadas((prev) => {
        if (!prev.has(idItem)) return prev;
        const siguiente = new Set(prev);
        siguiente.delete(idItem);
        return siguiente;
      });
    },
    [actualizarRenglones]
  );

  // Cierre con confirmación si hay renglones sin registrar
  const intentarCerrar = useCallback(async () => {
    if (isSaving) return;
    if (renglones.length > 0 && !resultado) {
      const ok = await confirm({
        title: "Salir sin registrar",
        message: hayComprasEnEntrada
          ? "¿Salir sin registrar la entrada? Las piezas siguen en Comprado."
          : "¿Salir sin registrar la entrada? Se perderán los productos escaneados.",
        confirmText: "Salir",
        cancelText: "Seguir editando",
        tone: "danger",
      });
      if (!ok) return;
    }
    onClose?.();
  }, [isSaving, renglones.length, resultado, hayComprasEnEntrada, confirm, onClose]);

  const handleRegistrar = useCallback(async () => {
    if (isSaving || esperandoComprasIniciales || renglonesCalculados.length === 0) return;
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

      const idsCompras = Array.from(
        new Set(renglonesCalculados.flatMap((r) => r.idsCompraEfectivos))
      );
      const idUsuario = user?.IdUsuario ?? user?.id_usuario ?? 1;
      const respuesta = await inventarioService.registrarEntrada({
        lineas: lineasPayload,
        idUsuario,
        nota: nota.trim(),
        compras: idsCompras,
      });

      const result = respuesta?.result || respuesta || { lineas: [], totalPiezas: totales.totalPiezas };
      const avisos = Array.isArray(result?.avisos) ? result.avisos : [];
      if (avisos.length > 0) {
        recargarAgenda({ silencioso: true });
      }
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
        avisos,
      });
    } catch (err) {
      const mensajeBase = err?.message || "No se pudo registrar la entrada de mercancía.";
      if (err?.status === 409) {
        setErrorServidor(
          `${mensajeBase} Si ya habías registrado esta entrada, ciérrala y no la registres otra vez.`
        );
        cargarComprasCompradas({ esPrimeraCarga: false });
      } else {
        setErrorServidor(mensajeBase);
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    isSaving,
    esperandoComprasIniciales,
    renglonesCalculados,
    user,
    nota,
    totales.totalPiezas,
    recargarAgenda,
    onEntradaRegistrada,
    imprimirAlRegistrar,
    imprimirEtiquetas,
    cargarComprasCompradas,
  ]);

  const handleNuevaEntrada = useCallback(() => {
    reiniciarEstado();
    cargarComprasCompradas({ esPrimeraCarga: true });
    enfocarBuscadorSiNoEsTactil();
  }, [reiniciarEstado, cargarComprasCompradas, enfocarBuscadorSiNoEsTactil]);

  return {
    searchInputRef,
    handleCodigoDetectado,
    fechaHoy,
    busqueda,
    setBusqueda,
    resultadosBusqueda,
    handleSeleccionarResultado,
    handleKeyDownBuscador,
    renglonesCalculados,
    hayComprasEnEntrada,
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
    cambiarIncluirCompraLigada,
    quitarRenglon,
    cargandoCompras,
    esperandoComprasIniciales,
    errorCompras,
    reintentarCargarCompras,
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
