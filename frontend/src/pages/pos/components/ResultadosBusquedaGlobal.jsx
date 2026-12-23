import { SearchX } from "lucide-react";
import { renderItemCard } from "./renderItemCard";

export default function ResultadosBusquedaGlobal({
  articulosParaMostrar,
  setSearchQuery,
  searchQuery,
  vehiculoState,
  handleAddItemWithLinkedPart,
  setPreviewImage,
}) {
  const hayVehiculo = Boolean(vehiculoState?.hayVehiculo);

  const limpiarTodo = () => {
    setSearchQuery("");
    if (hayVehiculo && vehiculoState?.limpiarVehiculo) {
      vehiculoState.limpiarVehiculo();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1 text-xs font-bold text-slate-500">
        <span>
          {searchQuery
            ? `Resultados de búsqueda global (${articulosParaMostrar.length}):`
            : `Artículos compatibles con el vehículo (${articulosParaMostrar.length}):`}
        </span>
        <button
          type="button"
          onClick={limpiarTodo}
          className="text-blue-600 hover:underline cursor-pointer"
        >
          {hayVehiculo && !searchQuery ? "Quitar filtro de vehículo" : "Limpiar búsqueda"}
        </button>
      </div>

      {articulosParaMostrar.length === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
          <SearchX className="h-10 w-10 text-slate-300" />
          <p className="mt-2 text-xs font-semibold">
            {searchQuery
              ? `No se encontraron productos con "${searchQuery}".`
              : "No se encontraron productos compatibles con este vehículo."}
          </p>
        </div>
      ) : (
        <div className="grid max-h-[580px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {articulosParaMostrar.map((item) => renderItemCard(item, handleAddItemWithLinkedPart, setPreviewImage))}
        </div>
      )}
    </div>
  );
}
