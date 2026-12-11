import Select from "../../../components/common/Select";

export default function FiltrosVentas({
  searchQuery,
  setSearchQuery,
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
    <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4 print:hidden">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Buscador unificado */}
        <div className="md:col-span-5 relative">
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
            placeholder="Buscar por folio (#123), concepto o producto..."
            className="w-full !pl-11 pr-8 py-2.5 bg-slate-50 rounded-2xl border border-slate-200 text-sm font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Fecha Inicio */}
        <div className="md:col-span-2">
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>

        {/* Fecha Fin */}
        <div className="md:col-span-2">
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>

        {/* Filtro Estado */}
        <div className="md:col-span-3">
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
              className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${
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
