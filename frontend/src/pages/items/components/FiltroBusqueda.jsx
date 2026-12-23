import BotonCamara from "../../../components/camara/BotonCamara";
export default function FiltroBusqueda({ q, setQ, soloPorCoordenada, setSoloPorCoordenada, filtroMacro, setCatPickerMacro, setCatPickerSearch, setShowCatPickerModal, selectedCategoria, setSelectedCategoria, catMap, filtroStock, setFiltroStock, onCodigoCamara }) {
  return (
    <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3 pt-0.5">
      {/* Buscador */}
      <div className="flex w-full items-center gap-2 sm:flex-1 sm:min-w-[340px]">
      <div className="relative min-w-0 flex-1">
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
          placeholder={
            soloPorCoordenada
              ? "Filtrar solo por coordenada física..."
              : "Buscar por nombre, clave, coordenada..."
          }
          className={`w-full !pl-11 pr-24 sm:pr-36 py-2.5 rounded-2xl border text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none transition-all ${
            soloPorCoordenada
              ? "border-indigo-400 bg-indigo-50/40 focus:border-indigo-600 focus:bg-white"
              : "border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white"
          }`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-2 gap-1.5">
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg transition-colors"
              title="Borrar búsqueda"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSoloPorCoordenada((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[12px] font-black transition-all cursor-pointer shadow-2xs select-none ${
              soloPorCoordenada
                ? "bg-indigo-600 text-white shadow-indigo-200 ring-2 ring-indigo-300 active:scale-95"
                : "bg-slate-200/90 text-slate-700 hover:bg-slate-300 hover:text-slate-900 active:scale-95"
            }`}
            title={
              soloPorCoordenada
                ? "Modo coordenada activo: solo busca por ubicación física. Clic para volver a búsqueda general."
                : "Activar búsqueda exclusiva por coordenada física (ej. DD8, A1)"
            }
          >
            <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span className="hidden sm:inline">Coordenada</span>
          </button>
        </div>
      </div>

      <BotonCamara onCodigo={onCodigoCamara} titulo="Buscar con la cámara" />
      </div>

      {/* Botón Popup Selector de Categoría */}
      <button
        type="button"
        onClick={() => {
          setCatPickerMacro(filtroMacro);
          setCatPickerSearch("");
          setShowCatPickerModal(true);
        }}
        className={`flex w-full sm:w-auto items-center justify-between sm:justify-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-2xs ${
          selectedCategoria !== "TODAS"
            ? "border-blue-300 bg-blue-50/80 text-blue-800"
            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
        }`}
      >
        <div className="flex items-center gap-2 truncate">
          <svg className="h-4 w-4 shrink-0 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="7" height="7" x="3" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="14" rx="1" />
            <rect width="7" height="7" x="3" y="14" rx="1" />
          </svg>
          <span className="truncate">
            {selectedCategoria === "TODAS"
              ? "Categoría: Todas"
              : `Categoría: ${catMap.get(String(selectedCategoria)) || selectedCategoria}`}
          </span>
        </div>
        {selectedCategoria !== "TODAS" ? (
          <span
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCategoria("TODAS");
            }}
            className="ml-1 rounded-full p-0.5 hover:bg-blue-200 text-blue-600 hover:text-blue-900"
            title="Quitar filtro de categoría"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </span>
        ) : (
          <svg className="h-3.5 w-3.5 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>

      {/* Filtro de Stock */}
      <div className="flex flex-wrap sm:flex-nowrap w-full sm:w-auto items-center justify-between sm:justify-start gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1 text-[12px] font-bold">
        <button
          type="button"
          onClick={() => setFiltroStock("TODOS")}
          className={`flex-auto sm:flex-initial text-center rounded-xl px-2 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-0 transition-all cursor-pointer whitespace-nowrap ${
            filtroStock === "TODOS" ? "bg-white text-slate-800 shadow-2xs font-extrabold" : "text-slate-500"
          }`}
        >
          Todos
        </button>
        <button
          type="button"
          onClick={() => setFiltroStock("BAJO_STOCK")}
          className={`flex-auto sm:flex-initial flex items-center justify-center gap-1 rounded-xl px-2 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-0 transition-all cursor-pointer whitespace-nowrap ${
            filtroStock === "BAJO_STOCK" ? "bg-amber-100 text-amber-900 shadow-2xs font-extrabold" : "text-slate-500"
          }`}
        >
          <svg className="h-3.5 w-3.5 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span>Bajo Stock</span>
        </button>
        <button
          type="button"
          onClick={() => setFiltroStock("AGOTADOS")}
          className={`flex-auto sm:flex-initial flex items-center justify-center gap-1 rounded-xl px-2 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-0 transition-all cursor-pointer whitespace-nowrap ${
            filtroStock === "AGOTADOS" ? "bg-rose-100 text-rose-900 shadow-2xs font-extrabold" : "text-slate-500"
          }`}
        >
          <svg className="h-3.5 w-3.5 shrink-0 text-rose-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <span>Agotados</span>
        </button>
      </div>
    </div>
  );
}
