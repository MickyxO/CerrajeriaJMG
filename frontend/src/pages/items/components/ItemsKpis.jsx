
export default function ItemsKpis({ metricas, filtroStock, setActiveTab, setFiltroStock }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {/* TOTAL CATÁLOGO */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Catálogo</span>
        <div className="mt-2 text-2xl font-black text-slate-800 sm:text-3xl">
          {metricas.totalItems}
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          {metricas.servicios} servicios · {metricas.totalItems - metricas.servicios} productos
        </span>
      </div>

      {/* ITEMS AGOTADOS (SIN EXISTENCIAS) */}
      <div
        onClick={() => {
          setActiveTab("ITEMS");
          setFiltroStock((prev) => (prev === "AGOTADOS" ? "TODOS" : "AGOTADOS"));
        }}
        className={`cursor-pointer rounded-3xl border p-4 shadow-xs transition-all ${
          filtroStock === "AGOTADOS"
            ? "border-rose-400 bg-rose-100/60 ring-2 ring-rose-400/40"
            : "border-rose-200/80 bg-rose-50/60 hover:bg-rose-100/40"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-wider text-rose-800">Agotados</span>
          <svg className="h-4 w-4 text-rose-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>
        <div className="mt-2 text-2xl font-black text-rose-800 sm:text-3xl">
          {metricas.agotados}
        </div>
        <span className="text-[11px] font-bold text-rose-700">Sin existencias (Click para filtrar)</span>
      </div>

      {/* ALERTAS DE STOCK BAJO */}
      <div
        onClick={() => {
          setActiveTab("ITEMS");
          setFiltroStock((prev) => (prev === "BAJO_STOCK" ? "TODOS" : "BAJO_STOCK"));
        }}
        className={`cursor-pointer rounded-3xl border p-4 shadow-xs transition-all ${
          filtroStock === "BAJO_STOCK"
            ? "border-amber-400 bg-amber-100/60 ring-2 ring-amber-400/40"
            : "border-amber-200/80 bg-amber-50/60 hover:bg-amber-100/40"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-800">Bajo Stock</span>
          <svg className="h-4 w-4 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <div className="mt-2 text-2xl font-black text-amber-800 sm:text-3xl">
          {metricas.alertasStock}
        </div>
        <span className="text-[11px] font-bold text-amber-700">Por agotarse (Click para filtrar)</span>
      </div>

      {/* CATEGORÍAS */}
      <div
        onClick={() => setActiveTab("CATEGORIAS")}
        className="cursor-pointer rounded-3xl border border-slate-200 bg-white p-4 shadow-xs hover:bg-slate-50"
      >
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Categorías</span>
        <div className="mt-2 text-2xl font-black text-slate-800 sm:text-3xl">
          {metricas.totalCategorias}
        </div>
        <span className="text-[11px] font-medium text-slate-500">Familias de llaves y servicios</span>
      </div>
    </div>
  );
}
