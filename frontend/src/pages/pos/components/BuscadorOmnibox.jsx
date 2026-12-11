

export default function BuscadorOmnibox({
  searchInputRef,
  searchByCoordinateOnly,
  subCategoriaId,
  subCategoriaActivaNombre,
  searchQuery,
  setSearchQuery,
  setActiveFastKeySubmenu,
  setSearchByCoordinateOnly,
}) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>
      <input
        ref={searchInputRef}
        type="text"
        className={`w-full rounded-2xl border py-3 pr-32 sm:pr-36 !pl-11 text-sm font-semibold text-slate-800 placeholder-slate-400 shadow-xs transition-all focus:outline-none ${
          searchByCoordinateOnly
            ? "border-indigo-400 bg-indigo-50/40 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            : "border-slate-300/90 bg-slate-50/70 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
        }`}
        placeholder={
          searchByCoordinateOnly
            ? (subCategoriaId !== null && subCategoriaActivaNombre
                ? `Filtrar por coordenada en ${subCategoriaActivaNombre}...`
                : "Filtrar solo por coordenada física (ej. DD8, A1)...")
            : (subCategoriaId !== null && subCategoriaActivaNombre
                ? `Buscar en ${subCategoriaActivaNombre}...`
                : "Buscar producto, coordenada física (ej. DD8), marca o ID...")
        }
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          if (e.target.value) setActiveFastKeySubmenu(null);
        }}
      />
      <div className="absolute inset-y-0 right-0 flex items-center pr-2 gap-1.5">
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              if (!("ontouchstart" in window || navigator.maxTouchPoints > 0)) {
                searchInputRef.current?.focus();
              }
            }}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg transition-colors"
            title="Borrar búsqueda"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setSearchByCoordinateOnly((prev) => !prev);
            if (!("ontouchstart" in window || navigator.maxTouchPoints > 0)) {
              searchInputRef.current?.focus();
            }
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs select-none ${
            searchByCoordinateOnly
              ? "bg-indigo-600 text-white shadow-indigo-200 ring-2 ring-indigo-300 active:scale-95"
              : "bg-slate-200/90 text-slate-700 hover:bg-slate-300 hover:text-slate-900 active:scale-95"
          }`}
          title={
            searchByCoordinateOnly
              ? "Modo coordenada activo: buscando exclusivamente por ubicación física. Clic para volver a búsqueda general."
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
  );
}
