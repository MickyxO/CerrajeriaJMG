import { useNavigate } from "react-router-dom";

export default function CajaEncabezado({
  estado,
  cajaData,
  isToday,
  abrirModalPrestamo,
  refresh,
  selectedDate,
}) {
  const navigate = useNavigate();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/25 text-amber-700 shadow-xs">
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <circle cx="12" cy="12" r="2" />
            <path d="M6 12h.01M18 12h.01" />
          </svg>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-800 tracking-tight sm:text-2xl">
              Control de Caja y Arqueo
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-extrabold uppercase tracking-wider ${
                estado === "ABIERTA"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border border-slate-200 bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  estado === "ABIERTA" ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                }`}
              />
              {estado === "ABIERTA" ? `Abierta #${cajaData?.IdCaja || ""}` : "Cerrada"}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Consulta de efectivo en mostrador, desglose por método de pago y corte del turno.
          </p>
        </div>
      </div>

      {/* ACCIONES SUPERIORES */}
      <div className="flex flex-wrap items-center gap-2">
        {estado === "ABIERTA" && isToday && (
          <button
            type="button"
            onClick={abrirModalPrestamo}
            className="flex items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-3.5 py-2.5 text-xs font-black text-indigo-700 hover:bg-indigo-100 active:scale-95 cursor-pointer shadow-xs"
            title="Registrar préstamo o devolución de cambio"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="8" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
              <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
            </svg>
            <span>Préstamo / Cambio</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate("/pos")}
          className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-black text-white shadow-sm shadow-blue-500/20 hover:from-blue-700 hover:to-indigo-700 active:scale-95 cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
          <span>Ir al POS</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
        >
          <svg className="h-4 w-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => refresh(selectedDate)}
          className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50 active:scale-95 cursor-pointer"
          title="Refrescar datos"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 21h5v-5" />
          </svg>
        </button>
      </div>
    </header>
  );
}
