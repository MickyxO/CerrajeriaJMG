

import { PackagePlus } from "lucide-react";

export default function EncabezadoPos({
  user,
  setShowRecibirModal,
  setShowDesperdicioModal,
  setDesperdicioError,
  setPrestamoTipo,
  setPrestamoMonto,
  setPrestamoTrabajador,
  setPrestamoNota,
  setPrestamoError,
  setShowPrestamoModal,
  setShowGastoModal,
  navigate,
}) {
  return (
    <header className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3 py-2.5 lg:px-4 lg:py-2 shadow-xs">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 border border-blue-100/80 text-blue-700 shadow-2xs">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold text-slate-900 leading-tight tracking-tight">
            Punto de Venta
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 sm:hidden truncate">
            Vendedor:{" "}
            <strong className="font-semibold text-slate-700">
              {user?.NombreCompleto || user?.Username || "Turno Actual"}
            </strong>
          </p>
        </div>
      </div>

      <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-1.5 shrink-0">
        {/* Botón Recibir mercancía */}
        <button
          type="button"
          onClick={() => setShowRecibirModal(true)}
          className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50/90 px-2.5 text-xs font-bold text-emerald-800 transition-all hover:bg-emerald-100 hover:border-emerald-400 hover:shadow-xs active:scale-95 cursor-pointer"
          title="Recibir mercancía"
          aria-label="Recibir mercancía"
        >
          <PackagePlus className="h-4 w-4 shrink-0 text-emerald-700" />
          <span className="hidden xl:inline whitespace-nowrap">Recibir mercancía</span>
        </button>

        {/* Botón Material Desperdiciado */}
        <button
          type="button"
          onClick={() => {
            setShowDesperdicioModal(true);
            setDesperdicioError("");
          }}
          className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50/90 px-2.5 text-xs font-bold text-amber-800 transition-all hover:bg-amber-100 hover:border-amber-400 hover:shadow-xs active:scale-95 cursor-pointer"
          title="Material Desperdiciado: registrar llaves dañadas, cortes fallidos o garantías"
          aria-label="Material Desperdiciado"
        >
          <svg className="h-4 w-4 shrink-0 text-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            <line x1="10" y1="11" x2="10" y2="17" />
            <line x1="14" y1="11" x2="14" y2="17" />
          </svg>
          <span className="hidden min-[1360px]:inline whitespace-nowrap">Material Desperdiciado</span>
        </button>

        {/* Botón Préstamo / Cambio */}
        <button
          type="button"
          onClick={() => {
            setPrestamoTipo("ENTRADA");
            setPrestamoMonto("");
            setPrestamoTrabajador(user?.NombreCompleto || user?.Username || "");
            setPrestamoNota("");
            setPrestamoError("");
            setShowPrestamoModal(true);
          }}
          className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-2.5 text-xs font-bold text-indigo-700 transition-all hover:bg-indigo-100 hover:border-indigo-300 hover:shadow-xs active:scale-95 cursor-pointer"
          title="Préstamo / Cambio"
          aria-label="Préstamo / Cambio"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
            <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
          </svg>
          <span className="hidden xl:inline whitespace-nowrap">Préstamo / Cambio</span>
        </button>

        {/* Botón Gasto Rápido */}
        <button
          type="button"
          onClick={() => setShowGastoModal(true)}
          className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 text-xs font-bold text-rose-700 transition-all hover:bg-rose-100 hover:border-rose-300 hover:shadow-xs active:scale-95 cursor-pointer"
          title="Registrar Gasto Rápido"
          aria-label="Gasto Rápido"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="8" y1="12" x2="16" y2="12" />
          </svg>
          <span className="hidden lg:inline whitespace-nowrap">+ Gasto Rápido</span>
        </button>

        {/* Botón Ver Caja */}
        <button
          type="button"
          onClick={() => navigate("/caja")}
          className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100 hover:border-slate-300 hover:shadow-xs active:scale-95 cursor-pointer"
          title="Caja del Día"
          aria-label="Caja del Día"
        >
          <svg className="h-4 w-4 shrink-0 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="6" width="20" height="12" rx="2" />
            <circle cx="12" cy="12" r="2" />
            <path d="M6 12h.01M18 12h.01" />
          </svg>
          <span className="hidden lg:inline whitespace-nowrap">Caja del Día</span>
        </button>
      </div>
    </header>
  );
}
