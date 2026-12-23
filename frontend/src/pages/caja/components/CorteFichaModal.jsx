import Ventana from "../../../components/common/Ventana";
import { formatMoney } from "../../../utils/formato";
import { fmtDate, fmtHorarioTurno } from "../utils/formatos";

export default function CorteFichaModal({
  corteModal,
  setCorteModal,
  setSelectedDate,
  setActiveTab,
}) {
  const horarioModal = fmtHorarioTurno(corteModal);
  const isAutoClose = horarioModal.isAutoClose;

  const fondoInicial = Number(corteModal.monto_inicial ?? 0);
  const ventasEfectivo = Number(corteModal.ventas_efectivo ?? 0);
  const prestamosEfectivo = Number(corteModal.prestamos_efectivo ?? 0);
  const prestamosDevueltos = Number(corteModal.prestamos_devueltos_efectivo ?? 0);
  const gastosEfectivo = Number(corteModal.gastos_efectivo ?? 0);
  const devolucionesEfectivo = Number(corteModal.devoluciones_efectivo ?? 0);
  const esperadoGuardado = Number(corteModal.monto_actual ?? 0);
  const sumaCalculada =
    fondoInicial +
    ventasEfectivo +
    prestamosEfectivo -
    prestamosDevueltos -
    gastosEfectivo -
    devolucionesEfectivo;
  const ajusteRegistros = esperadoGuardado - sumaCalculada;
  const tieneAjuste = Math.abs(ajusteRegistros) > 0.01;

  return (
    <Ventana
      etiqueta="Detalle del corte de caja"
      onCerrar={() => setCorteModal(null)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="flex w-full max-w-2xl flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header del Modal */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                <line x1="16" x2="16" y1="2" y2="6" />
                <line x1="8" x2="8" y1="2" y2="6" />
                <line x1="3" x2="21" y1="10" y2="10" />
                <path d="m9 16 2 2 4-4" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900">
                  Corte de Caja #{corteModal.id_caja}
                </h3>
                <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-black ${
                  corteModal.estado === "CERRADA"
                    ? "bg-slate-100 text-slate-700 border border-slate-200"
                    : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                }`}>
                  {corteModal.estado}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-semibold">
                Turno del {fmtDate(corteModal.fecha_apertura)}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-cerrar-ventana
            className="rounded-full bg-slate-100 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Grid de Auditoría y Turnos */}
        <div className="my-5 flex flex-col gap-4">
          {/* Turno y Horarios */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-100">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Apertura</span>
              <strong className="text-sm font-black text-slate-800">
                {horarioModal.openStr}
              </strong>
              <span className="text-xs text-slate-600">
                Responsable: <span className="font-bold text-slate-900">{corteModal.usuario_apertura_nombre}</span>
              </span>
            </div>

            <div className="flex flex-col gap-1 border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-4">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Cierre</span>
              <strong className="text-sm font-black text-slate-800">
                {horarioModal.closeStr}
              </strong>
              <span className="text-xs text-slate-600">
                Responsable: <span className="font-bold text-slate-900">{corteModal.usuario_cierre_nombre || (isAutoClose ? "Sistema" : "—")}</span>
              </span>
            </div>
          </div>

          {/* Conciliación de Efectivo (lista vertical que suma) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-3">
              Conciliación de Efectivo (Flujo en Mostrador)
            </h4>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                <span className="font-semibold text-slate-600">Fondo inicial</span>
                <strong className="font-black text-slate-800 tabular-nums">{formatMoney(fondoInicial)}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-emerald-50/60 px-3 py-2 border border-emerald-100">
                <span className="font-semibold text-emerald-800">+ Ventas en efectivo</span>
                <strong className="font-black text-emerald-800 tabular-nums">+{formatMoney(ventasEfectivo)}</strong>
              </div>
              {Math.abs(prestamosEfectivo) > 0.001 && (
                <div className="flex items-center justify-between rounded-xl bg-indigo-50/60 px-3 py-2 border border-indigo-100">
                  <span className="font-semibold text-indigo-800">+ Préstamos recibidos</span>
                  <strong className="font-black text-indigo-800 tabular-nums">+{formatMoney(prestamosEfectivo)}</strong>
                </div>
              )}
              {Math.abs(prestamosDevueltos) > 0.001 && (
                <div className="flex items-center justify-between rounded-xl bg-amber-50/60 px-3 py-2 border border-amber-100">
                  <span className="font-semibold text-amber-800">− Préstamos devueltos</span>
                  <strong className="font-black text-amber-800 tabular-nums">−{formatMoney(prestamosDevueltos)}</strong>
                </div>
              )}
              <div className="flex items-center justify-between rounded-xl bg-rose-50/60 px-3 py-2 border border-rose-100">
                <span className="font-semibold text-rose-800">− Gastos en efectivo</span>
                <strong className="font-black text-rose-800 tabular-nums">−{formatMoney(gastosEfectivo)}</strong>
              </div>
              {Math.abs(devolucionesEfectivo) > 0.001 && (
                <div className="flex items-center justify-between rounded-xl bg-blue-50/60 px-3 py-2 border border-blue-100">
                  <span className="font-semibold text-blue-800">− Devoluciones de ventas</span>
                  <strong className="font-black text-blue-800 tabular-nums">−{formatMoney(devolucionesEfectivo)}</strong>
                </div>
              )}
              {tieneAjuste && (
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 border border-dashed border-slate-300 text-slate-500">
                  <span className="font-semibold">Ajuste de registros anteriores</span>
                  <strong className="font-bold tabular-nums">
                    {ajusteRegistros >= 0 ? "+" : "−"}{formatMoney(Math.abs(ajusteRegistros))}
                  </strong>
                </div>
              )}
              <div className="mt-1 flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2.5 border border-slate-200">
                <span className="font-black text-slate-900">= Efectivo esperado</span>
                <strong className="text-base font-black text-slate-900 tabular-nums">{formatMoney(esperadoGuardado)}</strong>
              </div>
            </div>
          </div>

          {/* Resultado del Cierre */}
          {corteModal.estado === "CERRADA" ? (
            isAutoClose ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">
                    Arqueo físico
                  </span>
                  <strong className="text-2xl font-black text-slate-500 mt-1 block">
                    Sin contar
                  </strong>
                  <span className="text-[12px] text-slate-500 font-medium">
                    No se realizó conteo al finalizar el turno.
                  </span>
                </div>

                <div className="rounded-2xl bg-slate-100 p-4 border border-slate-200 text-slate-700">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider block text-slate-500">
                    Diferencia de Caja
                  </span>
                  <strong className="text-base font-black mt-1 block text-slate-700">
                    Sin contar (cierre automático)
                  </strong>
                  <span className="text-[12px] font-medium text-slate-600 block mt-0.5">
                    La caja se cerró sola al terminar el día. No se sabe si el efectivo coincidió.
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-200">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                    Efectivo Físico Contado
                  </span>
                  <strong className="text-2xl font-black text-emerald-900 mt-1 block">
                    {formatMoney(corteModal.monto_final)}
                  </strong>
                  <span className="text-[12px] text-emerald-600 font-medium">
                    Monto ingresado por el cajero al cerrar
                  </span>
                </div>

                <div className={`rounded-2xl p-4 border ${
                  Math.abs(corteModal.diferencia ?? 0) < 0.01
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : (corteModal.diferencia ?? 0) > 0
                    ? "bg-blue-50 border-blue-200 text-blue-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider block">
                    Diferencia de Caja
                  </span>
                  <strong className="text-2xl font-black mt-1 block">
                    {Math.abs(corteModal.diferencia ?? 0) < 0.01
                      ? "Cuadrada ($0.00)"
                      : `${(corteModal.diferencia ?? 0) > 0 ? "+" : ""}${formatMoney(corteModal.diferencia)}`}
                  </strong>
                  <span className="text-[12px] font-medium opacity-80">
                    {Math.abs(corteModal.diferencia ?? 0) < 0.01
                      ? "El dinero físico coincidió exactamente con el sistema."
                      : (corteModal.diferencia ?? 0) > 0
                      ? "Sobrante de efectivo reportado."
                      : "Faltante de efectivo reportado."}
                  </span>
                </div>
              </div>
            )
          ) : (
            <div className="rounded-2xl bg-amber-50 p-4 border border-amber-200 text-amber-900">
              <div className="flex items-center gap-2">
                <span className="text-base font-black">ℹ️</span>
                <span className="text-xs font-bold">Caja en curso: este turno aún no ha sido cerrado formalmente.</span>
              </div>
            </div>
          )}

          {/* Total Globales de Venta */}
          <div className="flex flex-wrap items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 border border-slate-200/80 text-xs">
            <span className="text-slate-500 font-bold">Total vendido en este turno (todas las formas de pago):</span>
            <strong className="text-sm font-black text-slate-900">{formatMoney(corteModal.total_ventas)}</strong>
          </div>
        </div>

        {/* Acciones del Modal */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => {
              if (corteModal.fecha_apertura) {
                setSelectedDate(corteModal.fecha_apertura);
                setActiveTab("MOVIMIENTOS");
                setCorteModal(null);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-black text-white hover:bg-slate-800 transition-all cursor-pointer shadow-xs"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
            <span>Cargar Movimientos de esta Fecha</span>
          </button>

          <button
            type="button"
            data-cerrar-ventana
            className="rounded-2xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </Ventana>
  );
}
