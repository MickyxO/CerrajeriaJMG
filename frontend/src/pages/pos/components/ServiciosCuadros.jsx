import { esItemServicioGeneral } from "../utils/servicios";
import { renderItemCard } from "./renderItemCard";

export default function ServiciosCuadros({ handleAddQuickService, articulosEnMacroActiva, handleAddItemWithLinkedPart, setPreviewImage }) {
  return (
    <div className="flex flex-col gap-3.5">
      {/* Cuadro de Servicio General Rectangular Ancho (Ocupa todo el ancho) */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleAddQuickService}
        className="group flex w-full items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-purple-300 bg-gradient-to-r from-purple-50/90 via-white to-purple-50/50 p-4 shadow-xs transition-all hover:border-purple-600 hover:bg-purple-50 hover:shadow-md active:scale-[0.99] cursor-pointer"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 shadow-xs transition-transform group-hover:scale-105">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <strong className="text-sm font-extrabold text-purple-950">
                + Servicio General (Al vuelo)
              </strong>
              <span className="rounded-md bg-purple-200/80 px-2 py-0.5 text-[10px] font-black text-purple-900">
                Personalizado
              </span>
            </div>
            <span className="text-xs text-slate-500">
              Toca para agregar un trabajo al ticket con descripción y precio libres al momento.
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden sm:inline-block text-xs font-bold text-purple-700 group-hover:underline">
            Agregar al ticket
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-600 text-white font-black shadow-xs transition-transform group-hover:translate-x-0.5">
            +
          </span>
        </div>
      </div>

      {/* Cuadrícula de Servicios Registrados en la Base de Datos */}
      {(() => {
        const serviciosRegistrados = articulosEnMacroActiva.filter((it) => !esItemServicioGeneral(it));

        return (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Servicios del Catálogo ({serviciosRegistrados.length})
              </span>
              <span className="text-[11px] text-slate-400">
                Toca cualquier servicio para añadirlo al ticket
              </span>
            </div>

            {serviciosRegistrados.length === 0 ? (
              <div className="flex h-36 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
                <p className="text-xs font-semibold">No hay servicios específicos registrados en el catálogo.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {serviciosRegistrados.map((item) => renderItemCard(item, handleAddItemWithLinkedPart, setPreviewImage))}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
