import ListaMovimientos from "./ListaMovimientos";
import TablaCortes from "./TablaCortes";

export default function MovimientosCajaSeccion({
  activeTab,
  setActiveTab,
  movimientosFiltrados,
  cortesHistorial,
  filtro,
  setFiltro,
  filtroCortes,
  setFiltroCortes,
  cortesFiltrados,
  canMutate,
  isAccionando,
  abrirAnularVenta,
  abrirEditarGasto,
  abrirAnularGasto,
  setCorteModal,
  setSelectedDate,
}) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
      {/* ENCABEZADO CON PESTAÑAS (TABS) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("MOVIMIENTOS")}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              activeTab === "MOVIMIENTOS"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" />
            </svg>
            <span>Movimientos de la Fecha ({movimientosFiltrados.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("CORTES")}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-black transition-all cursor-pointer ${
              activeTab === "CORTES"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
              <path d="m9 16 2 2 4-4" />
            </svg>
            <span>Historial de Cortes de Caja ({cortesHistorial.length})</span>
          </button>
        </div>

        {/* CONTROLES / FILTROS SEGÚN TAB */}
        {activeTab === "MOVIMIENTOS" ? (
          <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setFiltro("TODOS")}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                filtro === "TODOS" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setFiltro("ENTRADA")}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                filtro === "ENTRADA" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Ventas (Entradas)
            </button>
            <button
              type="button"
              onClick={() => setFiltro("SALIDA")}
              className={`rounded-xl px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                filtro === "SALIDA" ? "bg-rose-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Gastos (Salidas)
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="relative min-w-[260px]">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                placeholder="Buscar corte por fecha, ID o cajero…"
                value={filtroCortes}
                onChange={(e) => setFiltroCortes(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* CONTENIDO SEGÚN TAB ACTIVA */}
      {activeTab === "MOVIMIENTOS" ? (
        <ListaMovimientos
          movimientosFiltrados={movimientosFiltrados}
          canMutate={canMutate}
          isAccionando={isAccionando}
          abrirAnularVenta={abrirAnularVenta}
          abrirEditarGasto={abrirEditarGasto}
          abrirAnularGasto={abrirAnularGasto}
        />
      ) : (
        <TablaCortes
          cortesFiltrados={cortesFiltrados}
          setCorteModal={setCorteModal}
          setSelectedDate={setSelectedDate}
          setActiveTab={setActiveTab}
        />
      )}
    </section>
  );
}
