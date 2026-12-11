import { formatMoney } from "../../../utils/formato";
import { fmtDate, fmtHorarioTurno } from "../utils/formatos";

export default function CorteFichaModal({
  corteModal,
  setCorteModal,
  setSelectedDate,
  setActiveTab,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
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
            onClick={() => setCorteModal(null)}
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
          {(() => {
            const horarioModal = fmtHorarioTurno(corteModal);
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-100">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Apertura</span>
                  <strong className="text-sm font-black text-slate-800">
                    {horarioModal.openStr}
                  </strong>
                  <span className="text-xs text-slate-600">
                    Responsable: <span className="font-bold text-slate-900">{corteModal.usuario_apertura_nombre}</span>
                  </span>
                </div>

                <div className="flex flex-col gap-1 border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-4">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Cierre</span>
                  <strong className="text-sm font-black text-slate-800">
                    {horarioModal.closeStr}
                  </strong>
                  <span className="text-xs text-slate-600">
                    Responsable: <span className="font-bold text-slate-900">{corteModal.usuario_cierre_nombre}</span>
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Conciliación de Efectivo */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-3">
              Conciliación de Efectivo (Flujo en Mostrador)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Fondo Base</span>
                <strong className="text-sm font-black text-slate-800">{formatMoney(corteModal.monto_inicial)}</strong>
              </div>
              <div className="rounded-xl bg-emerald-50/60 p-3 border border-emerald-100">
                <span className="text-[10px] font-bold text-emerald-700 uppercase block">+ Ventas Efectivo</span>
                <strong className="text-sm font-black text-emerald-800">+{formatMoney(corteModal.ventas_efectivo)}</strong>
              </div>
              <div className="rounded-xl bg-rose-50/60 p-3 border border-rose-100">
                <span className="text-[10px] font-bold text-rose-700 uppercase block">- Gastos Efectivo</span>
                <strong className="text-sm font-black text-rose-800">-{formatMoney(corteModal.gastos_efectivo)}</strong>
              </div>
              <div className="rounded-xl bg-slate-100 p-3 border border-slate-200">
                <span className="text-[10px] font-extrabold text-slate-600 uppercase block">= Esperado Sistema</span>
                <strong className="text-sm font-black text-slate-900">{formatMoney(corteModal.monto_actual)}</strong>
              </div>
            </div>
          </div>

          {/* Resultado del Cierre Físico */}
          {corteModal.estado === "CERRADA" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-200">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                  Efectivo Físico Contado
                </span>
                <strong className="text-2xl font-black text-emerald-900 mt-1 block">
                  {formatMoney(corteModal.monto_final)}
                </strong>
                <span className="text-[11px] text-emerald-600 font-medium">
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
                <span className="text-[10px] font-extrabold uppercase tracking-wider block">
                  Diferencia de Caja
                </span>
                <strong className="text-2xl font-black mt-1 block">
                  {Math.abs(corteModal.diferencia ?? 0) < 0.01
                    ? "Cuadrada ($0.00)"
                    : `${(corteModal.diferencia ?? 0) > 0 ? "+" : ""}${formatMoney(corteModal.diferencia)}`}
                </strong>
                <span className="text-[11px] font-medium opacity-80">
                  {Math.abs(corteModal.diferencia ?? 0) < 0.01
                    ? "El dinero físico coincidió exactamente con el sistema."
                    : (corteModal.diferencia ?? 0) > 0
                    ? "Sobrante de efectivo reportado."
                    : "Faltante de efectivo reportado."}
                </span>
              </div>
            </div>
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
            <span className="text-slate-500 font-bold">Total Facturado en este día (Todas las formas de pago):</span>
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
            onClick={() => setCorteModal(null)}
            className="rounded-2xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
