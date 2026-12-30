import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  CircleMinus,
  ShoppingBag,
  Unlock,
  User,
} from "lucide-react";
import { cajaService } from "../services/caja.service";
import { useAuth } from "../hooks/useAuth";
import { formatMoney, formatFechaHoraMedia } from "../utils/formato";
import { tipoMovimientoCaja } from "../utils/movimientosCaja";
import ResumenAgendaInicio from "../components/agenda/ResumenAgendaInicio";

function sumByKey(rows, key) {
  if (!Array.isArray(rows)) return 0;
  return rows.reduce((acc, r) => acc + Number(r?.[key] ?? 0), 0);
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [flash, setFlash] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [estado, setEstado] = useState(null);
  const [cajaData, setCajaData] = useState(null);
  const [estadoMessage, setEstadoMessage] = useState(null);
  const [estadoAlertType, setEstadoAlertType] = useState(null);
  const [autoCloseNotice, setAutoCloseNotice] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [movimientos, setMovimientos] = useState([]);

  // Edición rápida de monto inicial (fondo de caja)
  const [isEditingMontoInicial, setIsEditingMontoInicial] = useState(false);
  const [nuevoMontoInicial, setNuevoMontoInicial] = useState("");
  const [isSavingMonto, setIsSavingMonto] = useState(false);

  const userId = user?.IdUsuario;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const [estadoRes, resumenRes, movsRes] = await Promise.all([
          cajaService.getEstado(),
          cajaService.getResumen(),
          cajaService.getMovimientos(),
        ]);

        if (cancelled) return;

        setEstado(estadoRes?.estado || null);
        setCajaData(estadoRes?.data || null);
        setEstadoMessage(estadoRes?.message || null);
        setEstadoAlertType(estadoRes?.alertType || null);
        applyAutoCloseNotice(estadoRes?.autoCloseNotice || null);
        setResumen(resumenRes?.data || null);
        setMovimientos(Array.isArray(movsRes?.data) ? movsRes.data : []);
      } catch (e) {
        if (cancelled) return;
        setError(e?.message || "Error cargando dashboard");
      } finally {
        if (cancelled) return;
        setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function applyAutoCloseNotice(notice) {
    if (!notice) {
      setAutoCloseNotice(null);
      return;
    }
    const key = notice?.idCaja ? `dismissed_autoclose_${notice.idCaja}` : null;
    if (key && sessionStorage.getItem(key) === "true") {
      setAutoCloseNotice(null);
    } else {
      setAutoCloseNotice(notice);
    }
  }

  function dismissAutoCloseNotice() {
    if (autoCloseNotice?.idCaja) {
      sessionStorage.setItem(`dismissed_autoclose_${autoCloseNotice.idCaja}`, "true");
    }
    setAutoCloseNotice(null);
  }

  useEffect(() => {
    const msg = location?.state?.flash;
    if (!msg) return;
    setFlash(String(msg));
    refreshDashboard().catch(() => {});
    navigate(location.pathname, { replace: true, state: {} });
  }, [location?.state, location.pathname, navigate]);

  async function refreshDashboard() {
    const [estadoRes, resumenRes, movsRes] = await Promise.all([
      cajaService.getEstado(),
      cajaService.getResumen(),
      cajaService.getMovimientos(),
    ]);
    setEstado(estadoRes?.estado || null);
    setCajaData(estadoRes?.data || null);
    setEstadoMessage(estadoRes?.message || null);
    setEstadoAlertType(estadoRes?.alertType || null);
    applyAutoCloseNotice(estadoRes?.autoCloseNotice || null);
    setResumen(resumenRes?.data || null);
    setMovimientos(Array.isArray(movsRes?.data) ? movsRes.data : []);
  }

  async function handleGuardarMontoInicial() {
    const n = Number(nuevoMontoInicial);
    if (!Number.isFinite(n) || n < 0) return;
    setIsSavingMonto(true);
    try {
      await cajaService.actualizarMontoInicial({ montoInicial: n, idUsuario: userId });
      setIsEditingMontoInicial(false);
      await refreshDashboard();
    } catch (e) {
      alert(e?.message || "Error al actualizar fondo inicial");
    } finally {
      setIsSavingMonto(false);
    }
  }

  const ventasTotal = useMemo(() => sumByKey(resumen?.ventas_desglose, "total_ventas"), [resumen]);
  const gastosTotal = useMemo(() => sumByKey(resumen?.gastos_desglose, "total_gastos"), [resumen]);
  const totalDevoluciones = Number(resumen?.total_devoluciones ?? 0);
  const ventasMostradas =
    resumen?.ventas_netas !== undefined && resumen?.ventas_netas !== null
      ? Number(resumen.ventas_netas)
      : ventasTotal;
  const ventasBrutas =
    resumen?.total_ventas !== undefined && resumen?.total_ventas !== null
      ? Number(resumen.total_ventas)
      : ventasTotal;

  const ventasEfectivo = useMemo(() => {
    if (Number.isFinite(Number(resumen?.ventas_efectivo))) return Number(resumen.ventas_efectivo);
    const row = (resumen?.ventas_desglose || []).find((v) => v.metodo_pago === "Efectivo");
    return Number(row?.total_ventas ?? 0);
  }, [resumen]);

  const gastosEfectivo = useMemo(() => {
    if (Number.isFinite(Number(resumen?.gastos_efectivo))) return Number(resumen.gastos_efectivo);
    const row = (resumen?.gastos_desglose || []).find((g) => g.metodo_pago === "Efectivo");
    return Number(row?.total_gastos ?? 0);
  }, [resumen]);

  const efectivoEnCaja = useMemo(() => {
    if (cajaData?.MontoActual !== undefined && cajaData?.MontoActual !== null) {
      return Number(cajaData.MontoActual);
    }
    if (resumen?.efectivo_en_caja !== undefined && resumen?.efectivo_en_caja !== null) {
      return Number(resumen.efectivo_en_caja);
    }
    const mi = Number(cajaData?.MontoInicial ?? resumen?.monto_inicial ?? 0);
    return mi + ventasEfectivo - gastosEfectivo;
  }, [cajaData, resumen, ventasEfectivo, gastosEfectivo]);

  const fechaHoy = useMemo(() => {
    const hoy = new Date();
    const largaRaw = hoy.toLocaleDateString("es-MX", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const larga = largaRaw ? largaRaw.charAt(0).toUpperCase() + largaRaw.slice(1) : "";
    const diaSemanaRaw = hoy.toLocaleDateString("es-MX", { weekday: "long" });
    const diaSemana = diaSemanaRaw
      ? diaSemanaRaw.charAt(0).toUpperCase() + diaSemanaRaw.slice(1)
      : "";
    const mesCorto = hoy
      .toLocaleDateString("es-MX", { month: "long" })
      .replace(/\.$/, "")
      .slice(0, 3)
      .toLowerCase();
    const corta = `${diaSemana} ${hoy.getDate()} ${mesCorto}`;
    return { larga, corta };
  }, []);

  const estadoCajaUi = useMemo(() => {
    const abierta = estado === "ABIERTA";
    if (abierta) {
      return {
        abierta: true,
        cerrada: false,
        etiquetaHeader: "Caja Activa (Turno de Hoy)",
        etiquetaHeaderCorta: "Caja activa",
        idCajaTexto: cajaData?.IdCaja ? `#${cajaData.IdCaja}` : null,
        badgeHeaderClass: "border-emerald-200 bg-emerald-50/80 text-emerald-800",
        puntoHeaderClass: "bg-emerald-500 animate-pulse",
      };
    }
    // Sin respuesta del servidor no se sabe si la caja está abierta o cerrada
    const cerrada = estado !== null;
    const etiqueta = cerrada ? "Caja cerrada" : isLoading ? "Consultando caja…" : "Caja sin datos";
    return {
      abierta: false,
      cerrada,
      etiquetaHeader: etiqueta,
      etiquetaHeaderCorta: etiqueta,
      idCajaTexto: null,
      badgeHeaderClass: "border-slate-200 bg-slate-100 text-slate-700",
      puntoHeaderClass: null,
    };
  }, [estado, cajaData, isLoading]);

  const ultimosMovimientos = useMemo(() => {
    const list = Array.isArray(movimientos) ? movimientos : [];
    return list.slice(-8).reverse();
  }, [movimientos]);

  return (
    <div className="flex flex-col gap-3.5 pb-8">
      {/* NOTIFICACIONES Y ALERTAS */}
      {flash && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 shadow-xs" role="status">
          {flash}
        </div>
      )}

      {estadoAlertType === "OPEN_OTHER_DAY" && estadoMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 shadow-xs" role="status">
          <svg className="h-4 w-4 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span>{estadoMessage}</span>
        </div>
      )}

      {autoCloseNotice?.message && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-800 shadow-xs" role="status">
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4 shrink-0 text-sky-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>{autoCloseNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={dismissAutoCloseNotice}
            className="text-sky-500 hover:text-sky-700 p-1 rounded-lg transition-colors cursor-pointer shrink-0"
            title="Cerrar aviso"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 shadow-xs">
          {error}
        </div>
      )}

      {/* HEADER DE BIENVENIDA */}
      <header className="flex items-center justify-between gap-3 rounded-3xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-xs">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
            <User className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-extrabold leading-tight tracking-tight text-slate-800">
              ¡Hola, {user?.NombreCompleto || user?.Username || "Cerrajería JMG"}!
            </h1>
            <p className="truncate text-xs font-medium text-slate-500">
              <span className="sm:hidden">{fechaHoy.corta}</span>
              <span className="hidden sm:inline">{fechaHoy.larga}</span>
            </p>
          </div>
        </div>

        {/* ESTADO DE CAJA HEADER BADGE */}
        <div className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs font-extrabold shadow-2xs ${estadoCajaUi.badgeHeaderClass}`}>
          {estadoCajaUi.puntoHeaderClass && (
            <span className={`h-2 w-2 rounded-full ${estadoCajaUi.puntoHeaderClass}`} />
          )}
          <span className="sm:hidden">{estadoCajaUi.etiquetaHeaderCorta}</span>
          <span className="hidden sm:inline">{estadoCajaUi.etiquetaHeader}</span>
          {estadoCajaUi.idCajaTexto ? (
            <span className="hidden opacity-70 sm:inline">{estadoCajaUi.idCajaTexto}</span>
          ) : null}
        </div>
      </header>

      <ResumenAgendaInicio />

      {/* ======================================================== */}
      {/* 1. BOTONES DE ACCIÓN RÁPIDA                              */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 gap-3">
        {/* BOTÓN 1: IR AL PUNTO DE VENTA (POS) */}
        <button
          type="button"
          onClick={() => navigate("/pos")}
          className="group flex min-h-[60px] items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 px-3.5 py-2.5 text-left text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] cursor-pointer"
        >
          <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-base font-black leading-tight tracking-tight">
              Punto de Venta
            </div>
            <div className="mt-0.5 hidden text-xs font-medium leading-tight text-blue-100 sm:block">
              Cobrar a un cliente
            </div>
          </div>
          <ArrowRight
            className="hidden h-4 w-4 shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5 sm:block"
            aria-hidden="true"
          />
        </button>

        {/* BOTÓN 2: CONTROL DE CAJA Y CORTE */}
        <button
          type="button"
          onClick={() => navigate("/caja")}
          className="group flex min-h-[60px] items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-left text-slate-800 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:scale-[0.99] cursor-pointer"
        >
          <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Banknote className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-base font-black leading-tight tracking-tight text-slate-800">
              Control de Caja
            </div>
            <div className="mt-0.5 hidden text-xs font-medium leading-tight text-slate-500 sm:block">
              Gastos y corte
            </div>
          </div>
          <ArrowRight
            className="hidden h-4 w-4 shrink-0 text-blue-600 transition-transform group-hover:translate-x-0.5 sm:block"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* ======================================================== */}
      {/* 2. KPIS DEL DÍA EN TARJETAS COMPACTAS                    */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {/* Efectivo esperado */}
        <div className="flex min-h-[58px] items-center gap-2.5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/30 px-3.5 py-2 shadow-xs">
          <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-700 sm:flex">
            <Banknote className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold leading-tight text-emerald-800">
              Efectivo esperado
            </div>
            {estadoCajaUi.abierta ? (
              <div className="mt-0.5 text-lg font-black leading-tight tabular-nums text-emerald-700">
                {formatMoney(efectivoEnCaja)}
              </div>
            ) : (
              <div className="mt-0.5 text-sm font-bold leading-tight text-slate-600">
                {estadoCajaUi.cerrada ? "Sin caja abierta" : "—"}
              </div>
            )}
          </div>
        </div>

        {/* Ventas de hoy */}
        <div className="flex min-h-[58px] items-center gap-2.5 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/70 via-white to-blue-50/30 px-3.5 py-2 shadow-xs">
          <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-100/80 text-blue-700 sm:flex">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold leading-tight text-blue-800">
              Ventas de hoy
            </div>
            <div className="mt-0.5 text-lg font-black leading-tight tabular-nums text-blue-700">
              {formatMoney(ventasMostradas)}
            </div>
            {totalDevoluciones > 0 && (
              <div className="mt-0.5 text-[11px] font-semibold leading-tight text-blue-600">
                Vendido {formatMoney(ventasBrutas)} menos devoluciones {formatMoney(totalDevoluciones)}
              </div>
            )}
          </div>
        </div>

        {/* Gastos de hoy */}
        <div className="flex min-h-[58px] items-center gap-2.5 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/70 via-white to-rose-50/30 px-3.5 py-2 shadow-xs">
          <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100/80 text-rose-700 sm:flex">
            <CircleMinus className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold leading-tight text-rose-800">
              Gastos de hoy
            </div>
            <div className="mt-0.5 text-lg font-black leading-tight tabular-nums text-rose-700">
              {formatMoney(gastosTotal)}
            </div>
          </div>
        </div>

        {/* Fondo inicial */}
        <div className="flex min-h-[58px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-xs">
          <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 sm:flex">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold leading-tight text-slate-600">
              Fondo inicial
            </div>
            <div className="mt-0.5">
              {estadoCajaUi.abierta ? (
                isEditingMontoInicial ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      className="min-w-0 w-20 flex-1 rounded-lg border border-blue-500 bg-white px-1.5 py-1 text-sm font-extrabold text-slate-800 focus:outline-none sm:flex-none"
                      value={nuevoMontoInicial}
                      onChange={(e) => setNuevoMontoInicial(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleGuardarMontoInicial();
                        if (e.key === "Escape") setIsEditingMontoInicial(false);
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleGuardarMontoInicial}
                      disabled={isSavingMonto}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                      title="Guardar"
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingMontoInicial(false)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
                      title="Cancelar"
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <div className="text-lg font-black leading-tight tabular-nums text-slate-800">
                      {formatMoney(cajaData?.MontoInicial ?? resumen?.monto_inicial ?? 0)}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNuevoMontoInicial(String(cajaData?.MontoInicial ?? resumen?.monto_inicial ?? 0));
                        setIsEditingMontoInicial(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                      title="Modificar fondo inicial"
                    >
                      <span>Editar</span>
                    </button>
                  </div>
                )
              ) : !estadoCajaUi.cerrada ? (
                <div className="text-sm font-bold leading-tight text-slate-600">—</div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/caja")}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-black text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-[0.99] cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Abrir caja</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. ÚLTIMOS MOVIMIENTOS DEL DÍA                           */}
      {/* ======================================================== */}
      <section className="flex flex-col gap-2 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" />
            </svg>
            <h2 className="text-sm font-extrabold text-slate-800">
              Últimos movimientos de hoy ({ultimosMovimientos.length})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/caja")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
            >
              Ver historial completo
            </button>
          </div>
        </div>

        <div>
          {isLoading ? (
            <div className="py-5 text-center text-xs font-semibold text-slate-400">
              Cargando movimientos...
            </div>
          ) : ultimosMovimientos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-slate-400">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                  <path d="M8 7h8M8 11h8M8 15h5" />
                </svg>
              </div>
              <p className="mt-2 text-xs font-semibold">No hay movimientos registrados hoy todavía.</p>
              <p className="text-[12px] text-slate-400">Las ventas del POS y los gastos aparecerán aquí en tiempo real.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {ultimosMovimientos.map((m) => {
                const info = tipoMovimientoCaja(m);
                return (
                  <div
                    key={`${m?.tipo}-${m?.id}-${m?.fechaHora}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 transition-all hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black ${info.badgeClass}`}
                      >
                        <span>{info.icono}</span>
                        <span>{info.etiqueta}</span>
                      </span>

                      <div className="flex flex-col">
                        <strong className="text-xs font-bold text-slate-800">
                          {m?.concepto || info.conceptoPorDefecto}
                        </strong>
                        <span className="text-[12px] text-slate-400">
                          {formatFechaHoraMedia(m?.fechaHora)} · {m?.metodoPago || "Efectivo"} · {m?.usuario || "Turno"}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={`text-sm font-black ${info.montoClass}`}>
                        {info.signo}{formatMoney(m?.monto)}
                      </div>
                      {info.esAnulado && (
                        <span className="text-[11px] font-bold text-rose-600 uppercase">Anulado</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
