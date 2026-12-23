import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { reportesService } from "../../services/reportes.service";
import InventarioReporte from "../../components/reportes/InventarioReporte";
import CompararMeses from "../../components/reportes/CompararMeses";
import ReporteImprimible from "../../components/reportes/ReporteImprimible";
import { useCompararMeses } from "../../hooks/useCompararMeses";
import ProductosMasVendidos from "../../components/reportes/ProductosMasVendidos";

const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 2,
});

function fmtMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "$0.00";
  return money.format(n);
}

const STORAGE_GANANCIA_ESTIMADA = "softsmith.reportes.gananciaEstimada";

function leerGananciaEstimadaActiva() {
  try {
    return window.localStorage?.getItem(STORAGE_GANANCIA_ESTIMADA) === "true";
  } catch {
    return false;
  }
}

function guardarGananciaEstimadaActiva(activa) {
  try {
    window.localStorage?.setItem(STORAGE_GANANCIA_ESTIMADA, activa ? "true" : "false");
  } catch {
    // Ignorar errores de almacenamiento (modo privado, cuota llena o restringido)
  }
}

function estiloSaldo(valor) {
  const n = Number(valor);
  const numero = Number.isFinite(n) ? n : 0;
  const esNegativo = numero < 0;
  return {
    valor: numero,
    esNegativo,
    claseColor: esNegativo ? "text-rose-600" : "text-emerald-600",
    prefijoSigno: esNegativo ? "" : "+",
  };
}

function resolverVistaGananciaEstimada(activa, gananciaEstimada) {
  if (!activa) {
    return {
      valorTexto: "Apagada",
      claseValor: "text-slate-400",
      descripcion: "Se calcula solo con los productos que tienen costo guardado.",
    };
  }

  const ganancia = gananciaEstimada?.ganancia;
  if (ganancia === null || ganancia === undefined || !Number.isFinite(Number(ganancia))) {
    return {
      valorTexto: "Sin datos",
      claseValor: "text-slate-400",
      descripcion: "Ningún producto vendido en este periodo tiene costo guardado.",
    };
  }

  const saldo = estiloSaldo(ganancia);
  const cobertura = Number(gananciaEstimada?.cobertura || 0).toFixed(1);
  return {
    valorTexto: fmtMoney(saldo.valor),
    claseValor: saldo.claseColor,
    descripcion: `Con ${fmtMoney(gananciaEstimada?.ventasConCosto)} de ${fmtMoney(
      gananciaEstimada?.ventasProductos
    )} vendidos en productos (${cobertura} %). No incluye servicios ni productos sin costo.`,
  };
}

function fmtDate(value) {
  if (!value) return "-";
  // Si viene YYYY-MM-DD, parsear sin desfase horario
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("es-MX", { year: "numeric", month: "short", day: "2-digit" });
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("es-MX", { year: "numeric", month: "short", day: "2-digit" });
}

const RANGE_OPTIONS = [
  { key: "today", label: "Hoy", sub: "Día actual" },
  { key: "7d", label: "Última semana", sub: "7 días" },
  { key: "30d", label: "Último mes", sub: "30 días" },
  { key: "90d", label: "Últimos 3 meses", sub: "90 días" },
  { key: "365d", label: "Este año", sub: "12 meses" },
];

// La hoja se arma en ReporteImprimible; las reglas de impresión están en index.css
function imprimirReporte() {
  document.body.classList.add("printing-reporte");
  window.addEventListener("afterprint", () => document.body.classList.remove("printing-reporte"), { once: true });
  window.print();
}

export default function ReportesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const itemId = (searchParams.get("itemId") ?? "").toString();
  const [range, setRange] = useState("7d");
  const [bestOrden, setBestOrden] = useState("ingresos");
  const [mostrarGananciaEstimada, setMostrarGananciaEstimada] = useState(() =>
    leerGananciaEstimadaActiva()
  );

  // Estados de datos
  const [resumenLoading, setResumenLoading] = useState(true);
  const [resumenError, setResumenError] = useState(null);
  const [resumenData, setResumenData] = useState(null);

  const [bestLoading, setBestLoading] = useState(true);
  const [bestError, setBestError] = useState(null);
  const [best, setBest] = useState([]);
  const bestRequestIdRef = useRef(0);

  const [itemLoading, setItemLoading] = useState(false);
  const [itemError, setItemError] = useState(null);
  const [itemReport, setItemReport] = useState(null);
  const detailRef = useRef(null);

  function toggleGananciaEstimada() {
    setMostrarGananciaEstimada((prev) => {
      const next = !prev;
      guardarGananciaEstimadaActiva(next);
      return next;
    });
  }

  // Sincronizar rango con query param inicial
  useEffect(() => {
    const fromUrl = (searchParams.get("range") ?? "").toString();
    if (fromUrl && RANGE_OPTIONS.some((r) => r.key === fromUrl)) {
      setRange(fromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateRange(next) {
    setRange(next);
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set("range", next);
      return p;
    });
  }

  function selectItem(nextItemId) {
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      if (!nextItemId) p.delete("itemId");
      else p.set("itemId", String(nextItemId));
      p.set("range", range);
      return p;
    });

    if (nextItemId) {
      setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }

  // Cargar resumen financiero general
  useEffect(() => {
    let cancelled = false;
    async function loadResumen() {
      setResumenLoading(true);
      setResumenError(null);
      try {
        const res = await reportesService.getResumenGeneral({ range });
        if (cancelled) return;
        setResumenData(res || null);
      } catch (e) {
        if (cancelled) return;
        setResumenError(e?.message || "Error al cargar resumen financiero");
        setResumenData(null);
      } finally {
        if (!cancelled) {
          setResumenLoading(false);
        }
      }
    }
    loadResumen();
    return () => {
      cancelled = true;
    };
  }, [range]);

  // Cargar mejores vendidos (conserva la lista anterior al cambiar orden y descarta respuestas viejas)
  useEffect(() => {
    let cancelled = false;
    const requestId = ++bestRequestIdRef.current;
    async function loadBest() {
      setBestLoading(true);
      setBestError(null);
      try {
        const res = await reportesService.getBestSellers({ range, limit: 10, orden: bestOrden });
        if (cancelled || requestId !== bestRequestIdRef.current) return;
        setBest(Array.isArray(res?.data) ? res.data : []);
      } catch (e) {
        if (cancelled || requestId !== bestRequestIdRef.current) return;
        setBestError(e?.message || "Error al cargar mejores vendidos");
      } finally {
        if (!cancelled && requestId === bestRequestIdRef.current) {
          setBestLoading(false);
        }
      }
    }
    loadBest();
    return () => {
      cancelled = true;
    };
  }, [range, bestOrden]);

  // Cargar detalle de producto seleccionado
  useEffect(() => {
    let cancelled = false;
    async function loadItem() {
      if (!itemId) {
        setItemReport(null);
        setItemError(null);
        setItemLoading(false);
        return;
      }

      setItemLoading(true);
      setItemError(null);
      try {
        const res = await reportesService.getReporteItem(itemId, { range });
        if (cancelled) return;
        setItemReport(res || null);
      } catch (e) {
        if (cancelled) return;
        setItemError(e?.message || "Error al cargar reporte del item");
        setItemReport(null);
      } finally {
        if (!cancelled) {
          setItemLoading(false);
        }
      }
    }

    loadItem();
    return () => {
      cancelled = true;
    };
  }, [itemId, range]);

  const comparacion = useCompararMeses();

  const kpis = resumenData?.resumen || {};
  const metodos = resumenData?.metodosPago || [];
  const tendencia = useMemo(
    () => (Array.isArray(resumenData?.tendenciaDiaria) ? resumenData.tendenciaDiaria : []),
    [resumenData]
  );
  const vendedores = resumenData?.vendedores || [];

  const totalDevoluciones = Number(kpis.totalDevoluciones || 0);
  const ventasNetas = Number(kpis.ventasNetas ?? Number(kpis.totalVentas || 0) - totalDevoluciones);
  const saldoVentasMenosGastos = estiloSaldo(kpis.ventasMenosGastos ?? kpis.gananciaNeta ?? 0);
  const vistaGananciaEstimada = resolverVistaGananciaEstimada(
    mostrarGananciaEstimada,
    resumenData?.gananciaEstimada
  );
  const hayDevolucionesEnTendencia = useMemo(
    () => tendencia.some((d) => Number(d.devoluciones || 0) > 0),
    [tendencia]
  );

  const maxDiaVenta = useMemo(() => {
    if (!tendencia.length) return 1;
    return Math.max(...tendencia.map((d) => d.ventas), 1);
  }, [tendencia]);

  const opcionRango = RANGE_OPTIONS.find((r) => r.key === range);
  const hoyTexto = fmtDate(new Date());
  const periodoTexto =
    range === "today" || !resumenData?.desde
      ? `${opcionRango?.label}, ${hoyTexto}`
      : `${opcionRango?.label} (${fmtDate(resumenData.desde)} al ${hoyTexto})`;

  return (
    <div className="space-y-6 text-slate-800">
      {resumenData && (
        <ReporteImprimible
          periodo={periodoTexto}
          resumen={kpis}
          gananciaEstimada={mostrarGananciaEstimada ? vistaGananciaEstimada.valorTexto : null}
          metodos={metodos}
          vendedores={vendedores}
          tendencia={tendencia}
          masVendidos={best}
          comparacion={comparacion.error ? null : comparacion.datos}
          formatearFecha={fmtDate}
        />
      )}
      {/* Cabecera Principal */}
      <div className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-4 bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm print:hidden">
        <div className="min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs shrink-0">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Inteligencia y Reportes</h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Resumen de ventas, gastos de caja y rendimiento de productos
              </p>
            </div>
          </div>
        </div>

        {/* Acciones Rápidas */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={imprimirReporte}
            disabled={resumenLoading || bestLoading || !resumenData}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs sm:text-sm transition-all border border-slate-300 shadow-sm cursor-pointer"
          >
            <svg className="h-4 w-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span>Imprimir</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/items")}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs sm:text-sm transition-all border border-slate-300 shadow-sm cursor-pointer"
          >
            <svg className="h-4 w-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 8 12 3 3 8l9 5 9-5Z" />
              <path d="M3 8v8l9 5 9-5V8" />
              <path d="M12 13v8" />
            </svg>
            <span>Catálogo</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/ventas")}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs sm:text-sm transition-all border border-slate-300 shadow-sm cursor-pointer"
          >
            <svg className="h-4 w-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M8 7h8M8 11h8M8 15h5" />
            </svg>
            <span>Tickets</span>
          </button>
        </div>
      </div>

      {/* Selector de Rango Temporal */}
      <div className="bg-white p-2.5 rounded-3xl border border-slate-200 shadow-sm grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap gap-2 print:hidden">
        <span className="col-span-2 sm:col-span-1 text-xs font-black uppercase tracking-wider text-slate-400 px-2 shrink-0">Periodo:</span>
        {RANGE_OPTIONS.map((r) => {
          const active = range === r.key;
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => updateRange(r.key)}
              className={`min-w-0 min-h-[44px] sm:min-h-0 sm:shrink-0 sm:whitespace-nowrap px-2.5 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-black transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-center cursor-pointer ${
                active
                  ? "bg-slate-900 text-white shadow-md shadow-slate-200"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200"
              }`}
            >
              <span>{r.label}</span>
              <span className={`text-[12px] font-medium ${active ? "text-slate-300" : "text-slate-400"}`}>
                ({r.sub})
              </span>
            </button>
          );
        })}
      </div>

      {/* 1. KPIs FINANCIEROS CLAVE */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-800 tracking-tight flex items-center gap-2">
            <svg className="h-5 w-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" />
              <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
            </svg>
            <span>Resumen Financiero Ejecutivo</span>
          </h2>
          {resumenLoading && <span className="text-xs text-indigo-600 font-bold animate-pulse">Actualizando métricas...</span>}
        </div>

        {resumenError && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm font-semibold">
            {resumenError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Tarjeta Ventas */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Ventas</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </div>
            </div>
            <div className="text-2xl 2xl:text-3xl font-black text-slate-900 mt-2 whitespace-nowrap">
              {fmtMoney(kpis.totalVentas)}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 mt-3 text-xs text-slate-500 font-medium">
              <span>{kpis.totalTickets || 0} tickets emitidos</span>
              <span className="text-slate-400 whitespace-nowrap">Prom: {fmtMoney(kpis.ticketPromedio)}</span>
            </div>
            {totalDevoluciones > 0 && (
              <div className="mt-2 text-xs font-bold text-rose-600">
                Devoluciones: −{fmtMoney(totalDevoluciones)} · Quedan {fmtMoney(ventasNetas)}
              </div>
            )}
          </div>

          {/* 2. Tarjeta Gastos de caja */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Gastos de caja</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                </svg>
              </div>
            </div>
            <div className="text-2xl 2xl:text-3xl font-black text-rose-600 mt-2 whitespace-nowrap">
              {fmtMoney(kpis.totalGastos)}
            </div>
            <div className="mt-3 text-xs text-slate-500 font-medium">
              {kpis.totalMovimientosGastos || 0} salidas registradas en caja
            </div>
          </div>

          {/* 3. Tarjeta Ventas menos gastos */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Ventas menos gastos</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                  <polyline points="16 7 22 7 22 13" />
                </svg>
              </div>
            </div>
            <div className={`text-2xl 2xl:text-3xl font-black mt-2 whitespace-nowrap ${saldoVentasMenosGastos.claseColor}`}>
              {fmtMoney(saldoVentasMenosGastos.valor)}
            </div>
            <div className="mt-3 text-xs font-semibold text-slate-500">
              No descuenta el costo de los productos
            </div>
          </div>

          {/* 4. Tarjeta Ganancia estimada (opcional, apagada por defecto) */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Ganancia estimada</span>
              <button
                type="button"
                role="switch"
                aria-checked={mostrarGananciaEstimada}
                aria-label="Mostrar ganancia estimada"
                onClick={toggleGananciaEstimada}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end -my-2 -mr-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl"
              >
                <span
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                    mostrarGananciaEstimada
                      ? "bg-blue-600 border-blue-600"
                      : "bg-slate-200 border-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      mostrarGananciaEstimada ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>
            </div>
            <div className={`text-2xl 2xl:text-3xl font-black mt-2 whitespace-nowrap ${vistaGananciaEstimada.claseValor}`}>
              {vistaGananciaEstimada.valorTexto}
            </div>
            <div className="mt-3 text-xs text-slate-500 font-medium leading-relaxed">
              {vistaGananciaEstimada.descripcion}
            </div>
          </div>
        </div>
      </section>

      <CompararMeses comparacion={comparacion} />

      {/* 2. MÉTODOS DE PAGO Y RENDIMIENTO DE VENDEDORES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Desglose por Método de Pago */}
        <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="14" x="2" y="5" rx="2" />
                <line x1="2" x2="22" y1="10" y2="10" />
              </svg>
              <h3 className="text-base font-black text-slate-900 tracking-tight">Ventas por Método de Pago</h3>
            </div>
            <span className="text-xs font-black px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full border border-slate-200">
              {metodos.length} métodos
            </span>
          </div>

          {metodos.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-400 font-medium bg-slate-50 rounded-2xl border border-slate-200">
              Sin registros en este periodo.
            </div>
          ) : (
            <div className="space-y-3">
              {metodos.map((m) => {
                const pct = Number(m.porcentaje || 0);
                return (
                  <div key={m.metodo} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-black text-slate-900 break-words">{m.metodo}</span>
                        <span className="text-xs text-slate-400 font-semibold whitespace-nowrap">({m.tickets} tickets)</span>
                      </div>
                      <div className="text-right shrink-0 whitespace-nowrap">
                        <span className="font-black text-slate-900">{fmtMoney(m.total)}</span>
                        <span className="text-xs text-slate-500 ml-2 font-bold">{pct.toFixed(1)}%</span>
                      </div>
                    </div>
                    {/* Barra de progreso */}
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Rendimiento por Vendedor */}
        <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <h3 className="text-base font-black text-slate-900 tracking-tight">Rendimiento por Vendedor</h3>
            </div>
            <span className="text-xs font-black px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full border border-slate-200">
              {vendedores.length} vendedores
            </span>
          </div>

          {vendedores.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-400 font-medium bg-slate-50 rounded-2xl border border-slate-200">
              Sin actividad de vendedores en este periodo.
            </div>
          ) : (
            <div className="space-y-3">
              {vendedores.map((v) => {
                const pct = Number(v.porcentaje || 0);
                return (
                  <div key={v.idUsuario ?? v.nombre} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-black text-slate-900 break-words">{v.nombre}</span>
                        <span className="text-xs text-slate-400 font-semibold whitespace-nowrap">({v.tickets} ventas)</span>
                      </div>
                      <div className="text-right shrink-0 whitespace-nowrap">
                        <span className="font-black text-slate-900">{fmtMoney(v.total)}</span>
                        <span className="text-xs text-slate-500 ml-2 font-bold">{pct.toFixed(1)}%</span>
                      </div>
                    </div>
                    {/* Barra de progreso */}
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 3. TENDENCIA DIARIA DE VENTAS Y GASTOS */}
      <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <h3 className="text-base font-black text-slate-900 tracking-tight">
              Evolución Diaria (Ventas vs Gastos)
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {tendencia.length} días con movimientos
          </span>
        </div>

        {tendencia.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400 font-medium bg-slate-50 rounded-2xl border border-slate-200">
            No se registraron ventas ni gastos en el rango seleccionado.
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            {/* Vista Móvil: Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100 bg-white">
              {tendencia.map((d) => {
                const ventaPct = (d.ventas / maxDiaVenta) * 100;
                const saldoDia = estiloSaldo(d.ventasMenosGastos ?? d.ganancia ?? 0);
                const devDia = Number(d.devoluciones || 0);
                return (
                  <div key={d.fecha} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-slate-900 whitespace-nowrap">{fmtDate(d.fecha)}</span>
                      <span className={`text-sm font-black whitespace-nowrap ${saldoDia.claseColor}`}>
                        {saldoDia.prefijoSigno}{fmtMoney(saldoDia.valor)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 gap-1.5 font-medium">
                      <span className="whitespace-nowrap">Ventas: <strong className="text-slate-800 font-bold">{fmtMoney(d.ventas)}</strong></span>
                      {devDia > 0 && (
                        <span className="whitespace-nowrap">Devoluciones: <strong className="text-rose-600 font-bold">−{fmtMoney(devDia)}</strong></span>
                      )}
                      {d.gastos > 0 && (
                        <span className="whitespace-nowrap">Gastos: <strong className="text-rose-600 font-bold">−{fmtMoney(d.gastos)}</strong></span>
                      )}
                      <span className="text-slate-400 font-semibold whitespace-nowrap">{d.tickets} {d.tickets === 1 ? "ticket" : "tickets"}</span>
                    </div>

                    {/* Barra de volumen diario */}
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-2 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(4, ventaPct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vista Desktop: Tabla completa (≥ md; columna Volumen solo ≥ xl) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-black text-xs uppercase tracking-wide">
                  <tr>
                    <th className="py-3 px-3 whitespace-nowrap">Fecha</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Ventas</th>
                    {hayDevolucionesEnTendencia && (
                      <th className="py-3 px-3 text-right whitespace-nowrap">Devoluciones</th>
                    )}
                    <th className="py-3 px-3 text-right whitespace-nowrap">Gastos</th>
                    <th className="py-3 px-3 text-right leading-tight">Ventas menos gastos</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Tickets</th>
                    <th className="hidden xl:table-cell py-3 px-3 w-1/5 whitespace-nowrap">Volumen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tendencia.map((d) => {
                    const ventaPct = (d.ventas / maxDiaVenta) * 100;
                    const saldoDia = estiloSaldo(d.ventasMenosGastos ?? d.ganancia ?? 0);
                    const devDia = Number(d.devoluciones || 0);
                    return (
                      <tr key={d.fecha} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">{fmtDate(d.fecha)}</td>
                        <td className="py-3 px-3 text-right font-black text-slate-900 whitespace-nowrap">{fmtMoney(d.ventas)}</td>
                        {hayDevolucionesEnTendencia && (
                          <td className="py-3 px-3 text-right font-bold text-rose-600 whitespace-nowrap">
                            {devDia > 0 ? `−${fmtMoney(devDia)}` : "-"}
                          </td>
                        )}
                        <td className="py-3 px-3 text-right font-bold text-rose-600 whitespace-nowrap">
                          {d.gastos > 0 ? fmtMoney(d.gastos) : "-"}
                        </td>
                        <td className={`py-3 px-3 text-right font-black whitespace-nowrap ${saldoDia.claseColor}`}>
                          {fmtMoney(saldoDia.valor)}
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-slate-500 whitespace-nowrap">{d.tickets}</td>
                        <td className="hidden xl:table-cell py-3 px-3">
                          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                            <div
                              className="bg-indigo-600 h-2.5 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(4, ventaPct))}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 4. TOP PRODUCTOS MÁS VENDIDOS */}
      <section>
        <ProductosMasVendidos
          items={best}
          loading={bestLoading}
          error={bestError}
          orden={bestOrden}
          onOrdenChange={setBestOrden}
          subtotalVentasPeriodo={resumenData?.resumen?.subtotalVentas || 0}
          selectedItemId={itemId}
          onSelectItem={selectItem}
        />
      </section>

      {/* 5. PRODUCTOS CON MENOS MOVIMIENTO (STOCK ESTANCADO - HORIZONTAL) */}
      <section>
        <InventarioReporte onSelectItem={selectItem} />
      </section>

      {/* 5. DRILL-DOWN / DETALLE POR PRODUCTO */}
      {itemId && (
        <section ref={detailRef} className="scroll-mt-6 bg-white p-4 sm:p-6 rounded-3xl border-2 border-indigo-200 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  Detalle de Producto: {itemReport?.item?.Nombre || `Item #${itemId}`}
                </h3>
                <p className="text-xs text-slate-400 font-medium">
                  Comportamiento individual durante el periodo seleccionado
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => selectItem("")}
              className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition-all cursor-pointer"
            >
              <span>Cerrar detalle</span>
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {itemLoading ? (
            <div className="p-8 text-center text-sm text-slate-400 font-medium">Cargando reporte de producto...</div>
          ) : itemError ? (
            <div className="p-4 bg-red-50 text-red-700 rounded-2xl text-sm font-semibold border border-red-200">
              {itemError}
            </div>
          ) : itemReport ? (
            <div className="space-y-6">
              {/* Tarjetas KPI del Item */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="text-[12px] font-black text-slate-400 uppercase">Unidades</div>
                  <div className="text-lg sm:text-xl xl:text-2xl font-black text-slate-900 mt-1 whitespace-nowrap">
                    {itemReport.resumen?.Unidades ?? 0}
                  </div>
                </div>
                <div className="p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="text-[12px] font-black text-slate-400 uppercase">Ingresos</div>
                  <div className="text-lg sm:text-xl xl:text-2xl font-black text-indigo-600 mt-1 whitespace-nowrap">
                    {fmtMoney(itemReport.resumen?.Ingresos)}
                  </div>
                </div>
                <div className="p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="text-[12px] font-black text-slate-400 uppercase">Tickets</div>
                  <div className="text-lg sm:text-xl xl:text-2xl font-black text-slate-900 mt-1 whitespace-nowrap">
                    {itemReport.resumen?.Tickets ?? 0}
                  </div>
                </div>
                <div className="p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="text-[12px] font-black text-slate-400 uppercase">Precio Promedio</div>
                  <div className="text-lg sm:text-xl xl:text-2xl font-black text-emerald-600 mt-1 whitespace-nowrap">
                    {fmtMoney(itemReport.resumen?.PrecioPromedio)}
                  </div>
                </div>
              </div>

              {/* Historial Diario del Item */}
              <div className="space-y-2">
                <h4 className="text-sm font-black text-slate-800">Historial Diario de este Producto</h4>
                {(itemReport.porDia || []).length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                    Sin ventas de este producto en el rango actual.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 overflow-hidden">
                    {/* Vista Móvil: Listado (< sm) */}
                    <div className="sm:hidden divide-y divide-slate-100 bg-white">
                      {itemReport.porDia.map((d) => (
                        <div key={String(d.Fecha)} className="p-3 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-800 text-xs whitespace-nowrap">{fmtDate(d.Fecha)}</div>
                            <div className="text-xs text-slate-500 font-semibold">{d.Unidades} {d.Unidades === 1 ? "unidad" : "unidades"}</div>
                          </div>
                          <div className="font-black text-indigo-700 text-sm whitespace-nowrap">{fmtMoney(d.Ingresos)}</div>
                        </div>
                      ))}
                    </div>

                    {/* Vista Desktop: Tabla (≥ sm) */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-black text-xs uppercase tracking-wide">
                          <tr>
                            <th className="py-2.5 px-3 whitespace-nowrap">Fecha</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">Unidades</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">Ingresos</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {itemReport.porDia.map((d) => (
                            <tr key={String(d.Fecha)} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-2.5 px-3 font-bold text-slate-800 whitespace-nowrap">{fmtDate(d.Fecha)}</td>
                              <td className="py-2.5 px-3 text-right font-black text-slate-900 whitespace-nowrap">{d.Unidades}</td>
                              <td className="py-2.5 px-3 text-right font-black text-indigo-700 whitespace-nowrap">
                                {fmtMoney(d.Ingresos)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
