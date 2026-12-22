import { ChevronDown, ChevronUp } from "lucide-react";
import CompatibilidadSection from "./CompatibilidadSection";
import FotoSection from "./FotoSection";

export default function MasDetallesSection({ form }) {
  const {
    activeTab,
    masDetallesAbierto,
    handleToggleMasDetalles,
    resumenMasDetalles,
    descripcion,
    setDescripcion,
  } = form;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shrink-0">
      <button
        type="button"
        onClick={handleToggleMasDetalles}
        aria-expanded={masDetallesAbierto}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 shrink-0">
          {masDetallesAbierto ? (
            <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
          )}
          <span>Más detalles (opcional)</span>
        </span>

        <span className="truncate text-[11px] font-semibold text-slate-500 text-right">
          {resumenMasDetalles}
        </span>
      </button>

      {masDetallesAbierto && (
        <div className="flex flex-col gap-3.5 border-t border-slate-200 bg-white p-3.5">
          {/* Compatibilidad vehicular (solo productos físicos) */}
          {activeTab !== "SERVICIO" && (
            <CompatibilidadSection
              compatibilidades={form.compatibilidades}
              cargandoCompatibilidad={form.cargandoCompatibilidad}
              marcasVehiculo={form.marcasVehiculo}
              cargarModelosDeMarca={form.cargarModelosDeMarca}
              obtenerModelosSugeridos={form.obtenerModelosSugeridos}
              onAgregarFila={form.handleAgregarFilaCompatibilidad}
              onActualizarFila={form.handleActualizarFilaCompatibilidad}
              onQuitarFila={form.handleQuitarFilaCompatibilidad}
            />
          )}

          {/* Fotografía */}
          <FotoSection form={form} />

          {/* Descripción */}
          <div className="flex flex-col gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="item-form-descripcion" className="font-bold text-slate-700">
                Descripción
              </label>
              <span className="text-[10px] font-semibold text-slate-400">
                {descripcion.length}/500
              </span>
            </div>
            <textarea
              id="item-form-descripcion"
              rows={3}
              maxLength={500}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Notas adicionales, detalles técnicos o referencias (opcional)..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none resize-y"
            />
          </div>
        </div>
      )}
    </div>
  );
}
