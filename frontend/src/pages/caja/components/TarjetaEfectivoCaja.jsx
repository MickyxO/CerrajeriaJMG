import { formatMoney, formatFechaHoraMedia } from "../../../utils/formato";

export default function TarjetaEfectivoCaja({
  efectivoEnCaja,
  cajaData,
  estado,
  isToday,
  openCerrarModal,
}) {
  return (
    <div className="flex flex-col justify-between rounded-3xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-white to-emerald-50/40 p-6 shadow-xs lg:col-span-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-900">
            <svg className="h-3.5 w-3.5 text-emerald-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
            <span>Efectivo esperado en caja</span>
          </span>
          <div className="mt-3 text-3xl font-black text-emerald-800 sm:text-4xl">
            {formatMoney(efectivoEnCaja)}
          </div>
          <p className="mt-1 text-xs font-semibold text-emerald-700">
            {estado === "CERRADA"
              ? "Lo que el sistema esperaba al cerrar."
              : "Lo que debería haber en el cajón según el sistema."}
          </p>
        </div>

        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-inner">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <circle cx="12" cy="12" r="2" />
            <path d="M6 12h.01M18 12h.01" />
          </svg>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span>Apertura: <strong>{formatFechaHoraMedia(cajaData?.HoraApertura ?? cajaData?.FechaApertura)}</strong></span>
        </div>

        {/* BOTÓN REALIZAR CORTE DE CAJA */}
        {estado === "ABIERTA" && isToday && (
          <button
            type="button"
            onClick={openCerrarModal}
            className="flex items-center gap-1.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-black text-rose-700 shadow-2xs hover:bg-rose-100 active:scale-95 cursor-pointer"
          >
            <svg className="h-3.5 w-3.5 text-rose-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M9 9h6v6H9z" />
            </svg>
            <span>Realizar Corte de Caja</span>
          </button>
        )}
      </div>
    </div>
  );
}
