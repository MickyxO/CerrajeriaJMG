
export default function VentasEncabezado({
  isLoading,
  loadVentas,
  setRangeHoy,
  setRange7Dias,
  setRangeMes,
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm print:hidden">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 shrink-0 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
            <path d="M8 7h8M8 11h8M8 15h5" />
          </svg>
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Historial de Tickets</h1>
          <p className="text-sm text-slate-500 font-medium">
            Consulta transaccional, reimpresión de comprobantes y devoluciones con reversión de inventario
          </p>
        </div>
      </div>

      {/* Acciones Rápidas de Fecha */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={setRangeHoy}
          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs transition-all border border-slate-200 cursor-pointer"
        >
          Hoy
        </button>
        <button
          type="button"
          onClick={setRange7Dias}
          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs transition-all border border-slate-200 cursor-pointer"
        >
          Últimos 7 días
        </button>
        <button
          type="button"
          onClick={setRangeMes}
          className="min-h-[44px] sm:min-h-0 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs transition-all border border-slate-200 cursor-pointer"
        >
          Este mes
        </button>
        <button
          type="button"
          onClick={loadVentas}
          disabled={isLoading}
          className="min-h-[44px] sm:min-h-0 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs sm:text-sm transition-all shadow-md shadow-indigo-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <svg className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 21h5v-5" />
          </svg>
          <span>{isLoading ? "Buscando..." : "Actualizar"}</span>
        </button>
      </div>
    </div>
  );
}
