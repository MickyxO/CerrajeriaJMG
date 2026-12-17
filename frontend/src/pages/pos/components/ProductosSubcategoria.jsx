import { Globe } from "lucide-react";
import { renderItemCard } from "./renderItemCard";
import FiltrosAutomotrices from "./FiltrosAutomotrices";

export default function ProductosSubcategoria({
  setSubCategoriaId,
  resetAutoFilters,
  subCategoriaActivaNombre,
  articulosParaMostrar,
  coincidenciasFueraDeCategoria = 0,
  searchQuery,
  setSearchQuery,
  macroTab,
  autoBrandFilter,
  setAutoBrandFilter,
  articulosSubcategoriaAutomotriz,
  autoFilterOptions,
  setAutoButtonsFilter,
  autoButtonsFilter,
  setAutoMechanismFilter,
  autoMechanismFilter,
  setAutoOnlyInStock,
  autoOnlyInStock,
  autoModelSearch,
  setAutoModelSearch,
  handleAddItemWithLinkedPart,
  setPreviewImage,
}) {
  const hayTexto = Boolean(searchQuery.trim());
  const handleBuscarEnTodoCatalogo = () => {
    setSubCategoriaId(null);
    resetAutoFilters();
  };
  const textoBotonGlobal = `Ver ${coincidenciasFueraDeCategoria} ${
    coincidenciasFueraDeCategoria === 1 ? "resultado" : "resultados"
  } en todo el catálogo`;
  return (
    <div className="flex flex-col min-w-0 max-w-full gap-2.5">
      {/* Barra de navegación superior con botón para regresar a los cuadros grandes */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
        <button
          type="button"
          onClick={() => {
            setSubCategoriaId(null);
            resetAutoFilters();
          }}
          className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-100 active:scale-95 cursor-pointer"
        >
          <svg className="h-3.5 w-3.5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span>Ver todas las categorías</span>
        </button>
        <div className="text-xs font-bold text-slate-700">
          {subCategoriaActivaNombre} ({articulosParaMostrar.length})
        </div>
      </div>

      {/* Indicador contextual de búsqueda acoplada a la categoría activa */}
      {searchQuery && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50/80 border border-blue-200/80 px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-blue-900">
              Buscando en {subCategoriaActivaNombre}:
            </span>
            <span className="font-bold text-slate-800 italic bg-white/80 px-2 py-0.5 rounded-md border border-blue-100">
              "{searchQuery}"
            </span>
            <span className="rounded-md bg-blue-200/70 px-1.5 py-0.5 text-[11px] font-black text-blue-900">
              {articulosParaMostrar.length} {articulosParaMostrar.length === 1 ? "resultado" : "resultados"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-xs font-bold text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
            >
              Limpiar
            </button>
          </div>
        </div>
      )}

      {/* FILTROS ESPECIALIZADOS DE AUTOMOTRIZ (POR MARCA, BOTONES, MECANISMO, STOCK Y MODELO) */}
      {macroTab === "AUTOMOTRIZ" && (
<FiltrosAutomotrices
  autoBrandFilter={autoBrandFilter}
  setAutoBrandFilter={setAutoBrandFilter}
  articulosSubcategoriaAutomotriz={articulosSubcategoriaAutomotriz}
  autoFilterOptions={autoFilterOptions}
  setAutoButtonsFilter={setAutoButtonsFilter}
  autoButtonsFilter={autoButtonsFilter}
  setAutoMechanismFilter={setAutoMechanismFilter}
  autoMechanismFilter={autoMechanismFilter}
  setAutoOnlyInStock={setAutoOnlyInStock}
  autoOnlyInStock={autoOnlyInStock}
  autoModelSearch={autoModelSearch}
  setAutoModelSearch={setAutoModelSearch}
  resetAutoFilters={resetAutoFilters}
/>
      )}

    {articulosParaMostrar.length === 0 ? (
      <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400 p-4">
        {searchQuery ? (
          <>
            <svg className="h-10 w-10 text-slate-300 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <p className="mt-1 text-xs font-bold text-slate-700">
              No se encontraron productos con "{searchQuery}" en {subCategoriaActivaNombre}.
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Quizá pertenezca a otra categoría o clasificación.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 cursor-pointer"
              >
                Limpiar búsqueda
              </button>
              {hayTexto && coincidenciasFueraDeCategoria > 0 && (
                <button
                  type="button"
                  onClick={handleBuscarEnTodoCatalogo}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition-all hover:border-blue-300 hover:bg-blue-100 active:scale-95 cursor-pointer"
                >
                  <Globe className="h-4 w-4 shrink-0" />
                  <span>{textoBotonGlobal}</span>
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <svg className="h-10 w-10 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 8 12 3 3 8l9 5 9-5Z" />
              <path d="M3 8v8l9 5 9-5V8" />
              <path d="M12 13v8" />
            </svg>
            <p className="mt-2 text-xs font-semibold">No hay productos en esta categoría.</p>
          </>
        )}
      </div>
    ) : (
      <>
        {hayTexto && coincidenciasFueraDeCategoria > 0 && (
          <button
            type="button"
            onClick={handleBuscarEnTodoCatalogo}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 transition-all hover:border-blue-300 hover:bg-blue-100 active:scale-[0.99] cursor-pointer"
          >
            <Globe className="h-4 w-4 shrink-0" />
            <span>{textoBotonGlobal}</span>
          </button>
        )}
        <div className="grid max-h-[560px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-5">
          {articulosParaMostrar.map((item) => renderItemCard(item, handleAddItemWithLinkedPart, setPreviewImage))}
        </div>
      </>
    )}
  </div>
  );
}
