
export default function FiltroMacroEstado({ filtroMacro, handleSelectMacro, countPorMacro, filtroEstado, setFiltroEstado, countPorEstado }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
      {/* Botones de Macro Clasificación */}
      <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold max-w-full">
        {/* Todas */}
        <button
          type="button"
          onClick={() => handleSelectMacro("TODAS")}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer ${
            filtroMacro === "TODAS"
              ? "bg-white text-slate-900 shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <svg className="h-3.5 w-3.5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="7" height="7" x="3" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="14" rx="1" />
            <rect width="7" height="7" x="3" y="14" rx="1" />
          </svg>
          <span>Todos</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
            filtroMacro === "TODAS" ? "bg-slate-100 text-slate-700" : "bg-slate-200/60 text-slate-500"
          }`}>
            {countPorMacro.TODAS}
          </span>
        </button>

        {/* Residencial */}
        <button
          type="button"
          onClick={() => handleSelectMacro("Residencial")}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer ${
            filtroMacro === "Residencial"
              ? "bg-emerald-600 text-white shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <svg className={`h-3.5 w-3.5 ${filtroMacro === "Residencial" ? "text-white" : "text-emerald-600"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>Residencial</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
            filtroMacro === "Residencial" ? "bg-emerald-700 text-white" : "bg-slate-200/60 text-slate-500"
          }`}>
            {countPorMacro.Residencial}
          </span>
        </button>

        {/* Automotriz */}
        <button
          type="button"
          onClick={() => handleSelectMacro("Automotriz")}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer ${
            filtroMacro === "Automotriz"
              ? "bg-indigo-600 text-white shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <svg className={`h-3.5 w-3.5 ${filtroMacro === "Automotriz" ? "text-white" : "text-indigo-600"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C1.4 11.2 1 12 1 13v3c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" />
            <circle cx="17" cy="17" r="2" />
          </svg>
          <span>Automotriz</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
            filtroMacro === "Automotriz" ? "bg-indigo-700 text-white" : "bg-slate-200/60 text-slate-500"
          }`}>
            {countPorMacro.Automotriz}
          </span>
        </button>

        {/* Accesorios */}
        <button
          type="button"
          onClick={() => handleSelectMacro("Accesorios")}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer ${
            filtroMacro === "Accesorios"
              ? "bg-amber-600 text-white shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <svg className={`h-3.5 w-3.5 ${filtroMacro === "Accesorios" ? "text-white" : "text-amber-600"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21 2-2 2m-1.5 1.5L10 13l-4 4-2-2 4-4 7.5-7.5" />
            <circle cx="7.5" cy="16.5" r="3.5" />
          </svg>
          <span>Accesorios</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
            filtroMacro === "Accesorios" ? "bg-amber-700 text-white" : "bg-slate-200/60 text-slate-500"
          }`}>
            {countPorMacro.Accesorios}
          </span>
        </button>

        {/* Servicios */}
        <button
          type="button"
          onClick={() => handleSelectMacro("Servicios")}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer ${
            filtroMacro === "Servicios"
              ? "bg-purple-600 text-white shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <svg className={`h-3.5 w-3.5 ${filtroMacro === "Servicios" ? "text-white" : "text-purple-600"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
          <span>Servicios</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
            filtroMacro === "Servicios" ? "bg-purple-700 text-white" : "bg-slate-200/60 text-slate-500"
          }`}>
            {countPorMacro.Servicios}
          </span>
        </button>
      </div>

      {/* Filtro de Estado: Activos / Inactivos / Todos */}
      <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold max-w-full">
        <button
          type="button"
          onClick={() => setFiltroEstado("ACTIVOS")}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer ${
            filtroEstado === "ACTIVOS"
              ? "bg-white text-emerald-700 shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>Activos</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
            filtroEstado === "ACTIVOS" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200/60 text-slate-500"
          }`}>
            {countPorEstado.ACTIVOS}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFiltroEstado("INACTIVOS")}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer ${
            filtroEstado === "INACTIVOS"
              ? "bg-rose-100 text-rose-800 shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          <span>Inactivos</span>
          <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
            filtroEstado === "INACTIVOS" ? "bg-rose-200 text-rose-900" : "bg-slate-200/60 text-slate-500"
          }`}>
            {countPorEstado.INACTIVOS}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFiltroEstado("TODOS")}
          className={`inline-flex items-center rounded-xl px-2.5 py-1.5 min-h-[44px] md:min-h-0 transition-all cursor-pointer shrink-0 whitespace-nowrap ${
            filtroEstado === "TODOS"
              ? "bg-white text-slate-800 shadow-2xs font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Todos ({countPorEstado.TODOS})
        </button>
      </div>
    </div>
  );
}
