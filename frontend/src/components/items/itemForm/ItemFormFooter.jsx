import { Check, Plus } from "lucide-react";

export default function ItemFormFooter({
  initialItem,
  isSaving,
  savingMode,
  mostrarGuardarYOtro = false,
  onGuardarYOtro,
  registradosEnSesion = 0,
  mostrarImprimirAlGuardar = false,
  imprimirEtiquetaAlGuardar = false,
  onToggleImprimirEtiqueta,
}) {
  const hayFilaSuperior = mostrarImprimirAlGuardar || registradosEnSesion > 0;

  return (
    <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/80 px-4 sm:px-6 py-3 shrink-0">
      {hayFilaSuperior && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {mostrarImprimirAlGuardar ? (
            <label className="inline-flex min-h-[44px] items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={imprimirEtiquetaAlGuardar}
                onChange={(e) => onToggleImprimirEtiqueta?.(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
              />
              <span>Imprimir etiqueta al guardar</span>
            </label>
          ) : (
            <span />
          )}

          {registradosEnSesion > 0 && (
            <span className="text-xs font-bold text-slate-500">
              {registradosEnSesion} registrados
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          data-cerrar-ventana
          disabled={isSaving}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-200/80 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
        >
          Cancelar
        </button>

        {mostrarGuardarYOtro && (
          <button
            type="button"
            disabled={isSaving}
            onClick={onGuardarYOtro}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-blue-600 bg-white px-4 py-2 text-xs font-extrabold text-blue-700 hover:bg-blue-50 active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isSaving && savingMode === "otro" ? (
              <>
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Guardar y registrar otro</span>
              </>
            )}
          </button>
        )}

        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-black text-white hover:bg-blue-700 active:scale-95 cursor-pointer shadow-xs disabled:opacity-50"
        >
          {isSaving && savingMode !== "otro" ? (
            <>
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Guardando...</span>
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>{initialItem ? "Guardar Cambios" : "Registrar Elemento"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
