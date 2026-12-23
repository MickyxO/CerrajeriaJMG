import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ventasService } from "../../../services/ventas.service";
import { toDateInputValue } from "../utils/formatos";
import { esVentaAnulada, normalizeVenta } from "../../../utils/ventas";
import { normalizarBusqueda } from "../../../utils/busquedaRefacciones";

const MAX_FOLIO_INT32 = 2147483647;
const DEBOUNCE_FOLIO_MS = 350;
// El backend filtra solo el día actual si faltan fechaInicio o fechaFin;
// este rango amplio consulta todo el historial sin modificar el backend.
const FECHA_INICIO_TODAS = "2000-01-01";
const FECHA_FIN_TODAS = "2099-12-31";

const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const CLIENTES_GENERICOS = new Set([
  "",
  "mostrador",
  "publico en general",
  "publico general",
]);

export function obtenerClienteVisible(venta) {
  const nombre = String(venta?.NombreCliente ?? venta?.nombre_cliente ?? "").trim();
  if (!nombre) return null;
  if (CLIENTES_GENERICOS.has(normalizarBusqueda(nombre))) return null;
  return nombre;
}

function extraerFolio(query) {
  const limpio = String(query || "").trim();
  if (!/^#?\d+$/.test(limpio)) return null;
  const digitos = limpio.replace(/^#/, "");
  const texto = digitos.replace(/^0+(?=\d)/, "");
  const numero = Number(digitos);
  const valido =
    Number.isSafeInteger(numero) && numero > 0 && numero <= MAX_FOLIO_INT32;
  return { texto, numero, valido };
}

function formatearFechaCorta(yyyyMmDd, incluirAnio = false) {
  if (!yyyyMmDd || !/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) return "";
  const [anio, mes, dia] = yyyyMmDd.split("-").map(Number);
  const mesTxt = MESES_CORTOS[mes - 1];
  if (!mesTxt) return yyyyMmDd;
  return incluirAnio ? `${dia} ${mesTxt} ${anio}` : `${dia} ${mesTxt}`;
}

function construirEtiquetaPeriodo(fechaInicio, fechaFin, hoyStr) {
  if (!fechaInicio || !fechaFin) return "Buscando en: hoy";
  if (fechaInicio === hoyStr && fechaFin === hoyStr) return "Buscando en: hoy";

  const anioActual = hoyStr.slice(0, 4);
  const incluirAnio =
    fechaInicio.slice(0, 4) !== anioActual || fechaFin.slice(0, 4) !== anioActual;

  const inicioTxt = formatearFechaCorta(fechaInicio, incluirAnio);
  const finTxt = formatearFechaCorta(fechaFin, incluirAnio);

  if (fechaInicio === fechaFin) {
    return `Buscando en: ${inicioTxt}`;
  }
  return `Buscando en: ${inicioTxt} – ${finTxt}`;
}

function construirContextoBusqueda({
  folioDetectado,
  folioResultado,
  textoBuscado,
  buscandoEnTodas,
  fechaInicio,
  fechaFin,
  hoyStr,
}) {
  if (folioDetectado) {
    const noEncontrado =
      folioResultado?.texto === folioDetectado.texto &&
      folioResultado?.estado === "no_encontrado";
    return {
      modo: "folio",
      etiquetaAlcance: "Buscando en todas las fechas",
      mostrarBotonTodas: false,
      mensajeVacio: noEncontrado
        ? `No existe el ticket #${folioDetectado.texto}`
        : null,
      mostrarBotonTodasEnVacio: false,
    };
  }

  if (buscandoEnTodas && textoBuscado) {
    return {
      modo: "texto_todas",
      etiquetaAlcance: "Buscando en todas las fechas",
      mostrarBotonTodas: false,
      mensajeVacio: `No hay tickets con «${textoBuscado}»`,
      mostrarBotonTodasEnVacio: false,
    };
  }

  const etiquetaAlcance = construirEtiquetaPeriodo(fechaInicio, fechaFin, hoyStr);

  if (textoBuscado) {
    return {
      modo: "texto_periodo",
      etiquetaAlcance,
      mostrarBotonTodas: true,
      mensajeVacio: `No hay tickets con «${textoBuscado}» en este periodo`,
      mostrarBotonTodasEnVacio: true,
    };
  }

  return {
    modo: "periodo",
    etiquetaAlcance,
    mostrarBotonTodas: false,
    mensajeVacio: "No se encontraron tickets con los filtros aplicados.",
    mostrarBotonTodasEnVacio: false,
  };
}

export default function useVentasLista() {
  const initialToday = useMemo(() => toDateInputValue(new Date()), []);
  const [fechaInicio, setFechaInicioState] = useState(initialToday);
  const [fechaFin, setFechaFinState] = useState(initialToday);

  const [searchQuery, setSearchQueryState] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("TODOS"); // 'TODOS', 'COMPLETADA', 'ANULADA'
  const [filtroMetodo, setFiltroMetodo] = useState("TODOS");

  // Listas y estados separados: periodo, todas las fechas y búsqueda por folio
  const [ventasPeriodo, setVentasPeriodo] = useState([]);
  const [loadingPeriodo, setLoadingPeriodo] = useState(true);
  const [errorPeriodo, setErrorPeriodo] = useState(null);

  const [ventasTodas, setVentasTodas] = useState(null);
  const [buscandoEnTodas, setBuscandoEnTodas] = useState(false);
  const [loadingTodas, setLoadingTodas] = useState(false);
  const [errorTodas, setErrorTodas] = useState(null);

  const [folioResultado, setFolioResultado] = useState(null);
  const [loadingFolio, setLoadingFolio] = useState(false);

  // Secuencias para evitar que respuestas atrasadas pisen a las más nuevas
  const periodoReqIdRef = useRef(0);
  const todasReqIdRef = useRef(0);
  const folioReqIdRef = useRef(0);
  const folioTimerRef = useRef(null);

  // Referencias al estado vigente para recargas y callbacks
  const fechaInicioRef = useRef(initialToday);
  const fechaFinRef = useRef(initialToday);
  const searchQueryRef = useRef("");
  const buscandoEnTodasRef = useRef(false);
  const ventasTodasRef = useRef(null);

  const cargarPeriodo = useCallback(async (inicio, fin) => {
    const reqId = ++periodoReqIdRef.current;
    setLoadingPeriodo(true);
    setErrorPeriodo(null);
    try {
      const res = await ventasService.getVentas({
        fechaInicio: inicio || undefined,
        fechaFin: fin || undefined,
      });
      if (reqId !== periodoReqIdRef.current) return;
      setVentasPeriodo(Array.isArray(res) ? res : []);
    } catch (e) {
      if (reqId !== periodoReqIdRef.current) return;
      setErrorPeriodo(e?.message || "Error al cargar tickets de venta");
      setVentasPeriodo([]);
    } finally {
      if (reqId === periodoReqIdRef.current) {
        setLoadingPeriodo(false);
      }
    }
  }, []);

  const cargarTodasLasFechas = useCallback(async ({ forzar = false } = {}) => {
    if (!forzar && Array.isArray(ventasTodasRef.current)) {
      setErrorTodas(null);
      setLoadingTodas(false);
      return;
    }

    const reqId = ++todasReqIdRef.current;
    setLoadingTodas(true);
    setErrorTodas(null);
    try {
      const res = await ventasService.getVentas({
        fechaInicio: FECHA_INICIO_TODAS,
        fechaFin: FECHA_FIN_TODAS,
      });
      if (reqId !== todasReqIdRef.current) return;
      const lista = Array.isArray(res) ? res : [];
      ventasTodasRef.current = lista;
      setVentasTodas(lista);
    } catch (e) {
      if (reqId !== todasReqIdRef.current) return;
      setErrorTodas(e?.message || "Error al cargar todos los tickets de venta");
    } finally {
      if (reqId === todasReqIdRef.current) {
        setLoadingTodas(false);
      }
    }
  }, []);

  const ejecutarBusquedaFolio = useCallback(async (folio) => {
    if (!folio) return;

    if (folioTimerRef.current) {
      clearTimeout(folioTimerRef.current);
      folioTimerRef.current = null;
    }

    const reqId = ++folioReqIdRef.current;

    if (!folio.valido) {
      setLoadingFolio(false);
      setFolioResultado({
        texto: folio.texto,
        estado: "no_encontrado",
        venta: null,
        error: null,
      });
      return;
    }

    setLoadingFolio(true);
    setFolioResultado(null);

    try {
      const venta = await ventasService.getVenta(folio.numero);
      if (reqId !== folioReqIdRef.current) return;

      if (!venta) {
        setFolioResultado({
          texto: folio.texto,
          estado: "no_encontrado",
          venta: null,
          error: null,
        });
        return;
      }

      setFolioResultado({
        texto: folio.texto,
        estado: "encontrado",
        venta,
        error: null,
      });
    } catch (e) {
      if (reqId !== folioReqIdRef.current) return;

      if (e?.status === 404) {
        setFolioResultado({
          texto: folio.texto,
          estado: "no_encontrado",
          venta: null,
          error: null,
        });
      } else {
        setFolioResultado({
          texto: folio.texto,
          estado: "error",
          venta: null,
          error: e?.message || "Error al buscar el ticket",
        });
      }
    } finally {
      if (reqId === folioReqIdRef.current) {
        setLoadingFolio(false);
      }
    }
  }, []);

  const salirDeTodasLasFechas = useCallback(() => {
    todasReqIdRef.current += 1;
    buscandoEnTodasRef.current = false;
    setBuscandoEnTodas(false);
    setLoadingTodas(false);
    setErrorTodas(null);
  }, []);

  const setSearchQuery = useCallback(
    (valor) => {
      const next = String(valor ?? "");
      const folioPrevio = extraerFolio(searchQueryRef.current);
      const folioNuevo = extraerFolio(next);

      searchQueryRef.current = next;
      setSearchQueryState(next);

      if (next.trim() === "" || folioNuevo) {
        salirDeTodasLasFechas();
      }

      // Si el folio normalizado no cambió (ej. "287" -> "#287"), conservamos el estado actual
      if (folioPrevio && folioNuevo && folioPrevio.texto === folioNuevo.texto) {
        return;
      }

      if (folioTimerRef.current) {
        clearTimeout(folioTimerRef.current);
        folioTimerRef.current = null;
      }
      folioReqIdRef.current += 1;

      if (!folioNuevo) {
        setLoadingFolio(false);
        setFolioResultado(null);
        return;
      }

      setFolioResultado(null);
      setLoadingFolio(true);
      folioTimerRef.current = setTimeout(() => {
        folioTimerRef.current = null;
        ejecutarBusquedaFolio(folioNuevo);
      }, DEBOUNCE_FOLIO_MS);
    },
    [salirDeTodasLasFechas, ejecutarBusquedaFolio]
  );

  const limpiarFolioSiAplica = useCallback(() => {
    if (extraerFolio(searchQueryRef.current)) {
      setSearchQuery("");
    }
  }, [setSearchQuery]);

  const setFechaInicio = useCallback(
    (valor) => {
      salirDeTodasLasFechas();
      limpiarFolioSiAplica();
      fechaInicioRef.current = valor;
      setFechaInicioState(valor);
    },
    [salirDeTodasLasFechas, limpiarFolioSiAplica]
  );

  const setFechaFin = useCallback(
    (valor) => {
      salirDeTodasLasFechas();
      limpiarFolioSiAplica();
      fechaFinRef.current = valor;
      setFechaFinState(valor);
    },
    [salirDeTodasLasFechas, limpiarFolioSiAplica]
  );

  const buscarAhora = useCallback(() => {
    const folio = extraerFolio(searchQueryRef.current);
    if (!folio) return;
    ejecutarBusquedaFolio(folio);
  }, [ejecutarBusquedaFolio]);

  const buscarEnTodasLasFechas = useCallback(() => {
    const texto = searchQueryRef.current.trim();
    if (!texto || extraerFolio(texto)) return;
    buscandoEnTodasRef.current = true;
    setBuscandoEnTodas(true);
    cargarTodasLasFechas({ forzar: false });
  }, [cargarTodasLasFechas]);

  const loadVentas = useCallback(async () => {
    const folioActual = extraerFolio(searchQueryRef.current);
    const enTodas = buscandoEnTodasRef.current;
    const inicioActual = fechaInicioRef.current;
    const finActual = fechaFinRef.current;

    if (folioActual) {
      ventasTodasRef.current = null;
      setVentasTodas(null);
      await Promise.all([
        ejecutarBusquedaFolio(folioActual),
        cargarPeriodo(inicioActual, finActual),
      ]);
      return;
    }

    if (enTodas) {
      await Promise.all([
        cargarTodasLasFechas({ forzar: true }),
        cargarPeriodo(inicioActual, finActual),
      ]);
      return;
    }

    ventasTodasRef.current = null;
    setVentasTodas(null);
    await cargarPeriodo(inicioActual, finActual);
  }, [ejecutarBusquedaFolio, cargarPeriodo, cargarTodasLasFechas]);

  useEffect(() => {
    cargarPeriodo(fechaInicio, fechaFin);
  }, [fechaInicio, fechaFin, cargarPeriodo]);

  useEffect(() => {
    return () => {
      if (folioTimerRef.current) {
        clearTimeout(folioTimerRef.current);
        folioTimerRef.current = null;
      }
      folioReqIdRef.current += 1;
      periodoReqIdRef.current += 1;
      todasReqIdRef.current += 1;
    };
  }, []);

  const folioDetectado = useMemo(() => extraerFolio(searchQuery), [searchQuery]);
  const textoBuscado = folioDetectado ? "" : searchQuery.trim();

  const isLoading = folioDetectado
    ? loadingFolio || folioResultado?.texto !== folioDetectado.texto
    : buscandoEnTodas
    ? loadingTodas
    : loadingPeriodo;

  const error = folioDetectado
    ? folioResultado?.texto === folioDetectado.texto &&
      folioResultado?.estado === "error"
      ? folioResultado.error
      : null
    : buscandoEnTodas
    ? errorTodas
    : errorPeriodo;

  const hoyStr = toDateInputValue(new Date());
  const contextoBusqueda = useMemo(
    () =>
      construirContextoBusqueda({
        folioDetectado,
        folioResultado,
        textoBuscado,
        buscandoEnTodas,
        fechaInicio,
        fechaFin,
        hoyStr,
      }),
    [
      folioDetectado,
      folioResultado,
      textoBuscado,
      buscandoEnTodas,
      fechaInicio,
      fechaFin,
      hoyStr,
    ]
  );

  // Filtrado reactivo en memoria
  const ventas = useMemo(() => {
    // Si se pidió por folio, se muestra aunque estado o método lo excluiría
    if (folioDetectado) {
      if (
        folioResultado?.texto === folioDetectado.texto &&
        folioResultado?.estado === "encontrado" &&
        folioResultado?.venta
      ) {
        return [normalizeVenta(folioResultado.venta)];
      }
      return [];
    }

    const origen = buscandoEnTodas
      ? Array.isArray(ventasTodas)
        ? ventasTodas
        : []
      : Array.isArray(ventasPeriodo)
      ? ventasPeriodo
      : [];

    const list = origen.map(normalizeVenta);
    const palabras = textoBuscado
      ? normalizarBusqueda(textoBuscado).split(" ").filter(Boolean)
      : [];

    return list.filter((v) => {
      // Filtro de texto por palabras, en cualquier orden y sin acentos
      if (textoBuscado) {
        if (palabras.length === 0) return false;
        const textoVenta = normalizarBusqueda(
          `${v.Concepto || ""} ${v.Vendedor || ""} ${v.NombreCliente || ""}`
        );
        if (!palabras.every((palabra) => textoVenta.includes(palabra))) {
          return false;
        }
      }

      // Filtro de estado
      const isAnulada = esVentaAnulada(v);

      if (filtroEstado === "COMPLETADA" && isAnulada) return false;
      if (filtroEstado === "ANULADA" && !isAnulada) return false;

      // Filtro de método de pago
      if (filtroMetodo !== "TODOS") {
        const metodo = (v.MetodoPago || "").toLowerCase();
        if (metodo !== filtroMetodo.toLowerCase()) return false;
      }

      return true;
    });
  }, [
    folioDetectado,
    folioResultado,
    buscandoEnTodas,
    ventasTodas,
    ventasPeriodo,
    textoBuscado,
    filtroEstado,
    filtroMetodo,
  ]);

  // Métricas rápidas de los tickets visibles
  const metricas = useMemo(() => {
    let totalFacturado = 0;
    let totalAnulado = 0;
    let countCompletadas = 0;
    let countAnuladas = 0;

    ventas.forEach((v) => {
      const isAnulada = esVentaAnulada(v);

      if (isAnulada) {
        countAnuladas++;
        totalAnulado += Number(v.Total || 0);
      } else {
        countCompletadas++;
        totalFacturado += Number(v.Total || 0);
      }
    });

    return {
      totalTickets: ventas.length,
      countCompletadas,
      countAnuladas,
      totalFacturado,
      totalAnulado,
    };
  }, [ventas]);

  const setRangeHoy = useCallback(() => {
    salirDeTodasLasFechas();
    limpiarFolioSiAplica();
    const v = toDateInputValue(new Date());
    fechaInicioRef.current = v;
    fechaFinRef.current = v;
    setFechaInicioState(v);
    setFechaFinState(v);
  }, [salirDeTodasLasFechas, limpiarFolioSiAplica]);

  const setRange7Dias = useCallback(() => {
    salirDeTodasLasFechas();
    limpiarFolioSiAplica();
    const end = new Date();
    const start = new Date();
    // Incluye el mismo día de la semana pasada (hoy y los 7 anteriores)
    start.setDate(start.getDate() - 7);
    const inicio = toDateInputValue(start);
    const fin = toDateInputValue(end);
    fechaInicioRef.current = inicio;
    fechaFinRef.current = fin;
    setFechaInicioState(inicio);
    setFechaFinState(fin);
  }, [salirDeTodasLasFechas, limpiarFolioSiAplica]);

  const setRangeMes = useCallback(() => {
    salirDeTodasLasFechas();
    limpiarFolioSiAplica();
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), 1);
    const inicio = toDateInputValue(start);
    const fin = toDateInputValue(end);
    fechaInicioRef.current = inicio;
    fechaFinRef.current = fin;
    setFechaInicioState(inicio);
    setFechaFinState(fin);
  }, [salirDeTodasLasFechas, limpiarFolioSiAplica]);

  return {
    fechaInicio,
    setFechaInicio,
    fechaFin,
    setFechaFin,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    filtroEstado,
    setFiltroEstado,
    filtroMetodo,
    setFiltroMetodo,
    ventas,
    metricas,
    contextoBusqueda,
    loadVentas,
    buscarAhora,
    buscarEnTodasLasFechas,
    setRangeHoy,
    setRange7Dias,
    setRangeMes,
  };
}
