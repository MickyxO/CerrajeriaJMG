import { renderItemCard } from "./renderItemCard";

export default function ResultadosBusquedaGlobal({ articulosParaMostrar, setSearchQuery, searchQuery, handleAddItemWithLinkedPart, setPreviewImage }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1 text-xs font-bold text-slate-500">
        <span>Resultados de búsqueda global ({articulosParaMostrar.length}):</span>
        <button
          type="button"
          onClick={() => setSearchQuery("")}
          className="text-blue-600 hover:underline cursor-pointer"
        >
          Limpiar búsqueda
        </button>
      </div>

      {articulosParaMostrar.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
          <svg className="h-10 w-10 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <p className="mt-2 text-xs font-semibold">No se encontraron productos con "{searchQuery}".</p>
        </div>
      ) : (
        <div className="grid max-h-[580px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-5">
          {articulosParaMostrar.map((item) => renderItemCard(item, handleAddItemWithLinkedPart, setPreviewImage))}
        </div>
      )}
    </div>
  );
}
