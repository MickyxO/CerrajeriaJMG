import Select from "../../../components/common/Select";
import { CalendarRange } from "lucide-react";

export default function FiltrosVentas({
  searchQuery,
  setSearchQuery,
  onBuscarEnter,
  etiquetaAlcance,
  mostrarBuscarTodas,
  onBuscarTodas,
  fechaInicio,
  setFechaInicio,
  fechaFin,
  setFechaFin,
  filtroEstado,
  setFiltroEstado,
  filtroMetodo,
  setFiltroMetodo,
}) {
  return (
    <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3 print:hidden">
      <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_168px_168px_180px] gap-3">
        {/* Buscador unificado */}
        <div className="sm:col-span-3 xl:col-span-1 relative min-w-0">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onBuscarEnter?.();
              }
            }}
            placeholder="Folio, producto, cliente o vendedor"
            className="w-full min-h-[44px] sm:min-h-[40px] !pl-11 pr-10 py-2.5 bg-slate-50 rounded-2xl border border-slate-200 text-sm font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Limpiar búsqueda"
              className="absolute inset-y-0 right-0 flex items-center justify-center min-w-[44px] sm:min-w-[36px] text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Fecha Inicio */}
        <div className="min-w-0">
          <input
            type="date"
            aria-label="Fecha de inicio"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="w-full min-w-0 min-h-[44px] sm:min-h-[40px] px-3 py-2 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
          />
        </div>

        {/* Fecha Fin */}
        <div className="min-w-0">
          <input
            type="date"
            aria-label="Fecha de fin"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            className="w-full min-w-0 min-h-[44px] sm:min-h-[40px] px-3 py-2 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
          />
        </div>

        {/* Filtro Estado */}
        <div className="min-w-0">
          <Select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            options={[
              { value: "TODOS", label: "Todos los estados" },
              { value: "COMPLETADA", label: "Solo Completadas" },
              { value: "ANULADA", label: "Solo Anuladas" },
            ]}
          />
        </div>
      </div>

      {/* Alcance de la búsqueda y acceso a todas las fechas */}
      {etiquetaAlcance && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-500">{etiquetaAlcance}</span>
          {mostrarBuscarTodas && (
            <button
              type="button"
              onClick={onBuscarTodas}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[32px] px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-xs border border-blue-200 transition-colors cursor-pointer"
            >
              <CalendarRange className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Buscar en todas las fechas</span>
            </button>
          )}
        </div>
      )}

      {/* Filtros de método de pago rápidos */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
        <span className="text-xs font-bold text-slate-400 mr-2">Método de pago:</span>
        {["TODOS", "Efectivo", "Tarjeta", "Transferencia"].map((m) => {
          const active = filtroMetodo === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => setFiltroMetodo(m)}
              className={`min-h-[44px] sm:min-h-0 px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
              }`}
            >
              {m}
            </button>
          );
        })}
      </div>
    </div>
  );
}
