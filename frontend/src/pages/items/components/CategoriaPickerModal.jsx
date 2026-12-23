import Ventana from "../../../components/common/Ventana";
import ImagenMiniatura from "../../../components/common/ImagenMiniatura";
import { normalizeClasif } from "../utils/clasificacion";

export default function CategoriaPickerModal({ items, categorias, categoriasParaPicker, countPorCategoria, catPickerSearch, setCatPickerSearch, catPickerMacro, setCatPickerMacro, selectedCategoria, setSelectedCategoria, filtroMacro, setFiltroMacro, setShowCatPickerModal }) {
  return (
    <Ventana
      etiqueta="Seleccionar categoría"
      onCerrar={() => setShowCatPickerModal(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="flex flex-col w-full max-w-4xl max-h-[88vh] rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
          <div>
            <h3 className="text-base font-black text-slate-900">Seleccionar Categoría</h3>
            <p className="text-xs text-slate-500 font-medium">
              Explora y filtra los productos por su familia o categoría
            </p>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer transition-colors" aria-label="Cerrar"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Controles de Búsqueda y Macro-filtro dentro del Modal */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between bg-white">
          {/* Buscador de categorías */}
          <div className="relative w-full sm:w-80">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Buscar categoría..."
              className="w-full !pl-11 pr-8 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              value={catPickerSearch}
              onChange={(e) => setCatPickerSearch(e.target.value)}
            />
            {catPickerSearch && (
              <button
                type="button"
                onClick={() => setCatPickerSearch("")}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Macro tabs dentro del modal */}
          <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1 text-[12px] font-bold">
            {["TODAS", "Residencial", "Automotriz", "Accesorios", "Servicios"].map((macro) => (
              <button
                key={macro}
                type="button"
                onClick={() => setCatPickerMacro(macro)}
                className={`rounded-xl px-2.5 py-1.5 transition-all cursor-pointer ${
                  catPickerMacro === macro
                    ? "bg-blue-600 text-white shadow-2xs font-black"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {macro === "TODAS" ? "Todas" : macro}
              </button>
            ))}
          </div>
        </div>

        {/* Grid de Categorías con scroll */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {/* Card: TODAS LAS CATEGORÍAS */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategoria("TODAS");
                setShowCatPickerModal(false);
              }}
              className={`group flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all cursor-pointer text-center relative ${
                selectedCategoria === "TODAS"
                  ? "border-blue-600 bg-blue-50/50 shadow-xs"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border mb-2.5 transition-transform group-hover:scale-105 ${
                selectedCategoria === "TODAS" ? "border-blue-200 bg-blue-100 text-blue-700" : "border-slate-200 bg-slate-100 text-slate-500"
              }`}>
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="7" height="7" x="3" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="3" rx="1" />
                  <rect width="7" height="7" x="14" y="14" rx="1" />
                  <rect width="7" height="7" x="3" y="14" rx="1" />
                </svg>
              </div>
              <span className="text-xs font-black text-slate-800 line-clamp-1">Todas las categorías</span>
              <span className="mt-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                {items.length} productos
              </span>
              {selectedCategoria === "TODAS" && (
                <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              )}
            </button>

            {/* Cards de cada categoría */}
            {categoriasParaPicker.map((cat) => {
              const catId = cat.IdCategoria ?? cat.id_categoria;
              const catIdStr = String(catId);
              const isSelected = selectedCategoria === catIdStr;
              const catName = cat.NombreCategoria ?? cat.nombre;
              const catClasif = normalizeClasif(cat.Clasificacion ?? cat.clasificacion);
              const count = countPorCategoria.get(catIdStr) || 0;
              const imgUrl = cat.ImagenUrl ?? cat.imagen_url ?? null;

              const iconoCategoria = (
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border mb-2.5 transition-transform group-hover:scale-105 ${
                  isSelected ? "border-blue-200 bg-blue-100 text-blue-700" : "border-slate-200 bg-slate-100 text-slate-500"
                }`}>
                  {catClasif === "Automotriz" ? (
                    <svg className="h-6 w-6 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C1.4 11.2 1 12 1 13v3c0 .6.4 1 1 1h2" />
                      <circle cx="7" cy="17" r="2" />
                      <circle cx="17" cy="17" r="2" />
                    </svg>
                  ) : catClasif === "Residencial" ? (
                    <svg className="h-6 w-6 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  ) : catClasif === "Servicios" ? (
                    <svg className="h-6 w-6 text-purple-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                    </svg>
                  ) : (
                    <svg className="h-6 w-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m21 2-2 2m-1.5 1.5L10 13l-4 4-2-2 4-4 7.5-7.5" />
                      <circle cx="7.5" cy="16.5" r="3.5" />
                    </svg>
                  )}
                </div>
              );

              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => {
                    setSelectedCategoria(catIdStr);
                    // Si el macro actual no coincide con la clasificación de la categoría, sincronizar
                    if (filtroMacro !== "TODAS" && filtroMacro !== catClasif) {
                      setFiltroMacro(catClasif);
                    }
                    setShowCatPickerModal(false);
                  }}
                  className={`group flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all cursor-pointer text-center relative ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/50 shadow-xs"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <ImagenMiniatura
                    url={imgUrl}
                    alt={catName}
                    loading="lazy"
                    className="h-12 w-12 rounded-2xl border border-slate-200 object-cover p-0.5 mb-2.5 transition-transform group-hover:scale-105"
                    placeholder={iconoCategoria}
                  />

                  <span className="text-xs font-black text-slate-800 line-clamp-1">{catName}</span>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-black uppercase ${
                      catClasif === "Automotriz" ? "bg-indigo-50 text-indigo-700" :
                      catClasif === "Residencial" ? "bg-emerald-50 text-emerald-700" :
                      catClasif === "Servicios" ? "bg-purple-50 text-purple-700" :
                      "bg-amber-50 text-amber-700"
                    }`}>
                      {catClasif}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {count} items
                    </span>
                  </div>

                  {isSelected && (
                    <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {categoriasParaPicker.length === 0 && (
            <div className="py-12 text-center text-xs font-semibold text-slate-400">
              No se encontraron categorías con los filtros aplicados.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-3 bg-slate-50 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Mostrando {categoriasParaPicker.length} de {categorias.length} categorías
          </span>
          <button
            type="button"
            data-cerrar-ventana
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </Ventana>
  );
}
