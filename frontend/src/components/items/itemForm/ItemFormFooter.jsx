import { Check } from "lucide-react";

export default function ItemFormFooter({ initialItem, onClose, isSaving }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 sm:px-6 py-3 shrink-0">
      <button
        type="button"
        onClick={onClose}
        className="rounded-xl bg-slate-200/80 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={isSaving}
        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-black text-white hover:bg-blue-700 active:scale-95 cursor-pointer shadow-xs disabled:opacity-50"
      >
        {isSaving ? (
          <>
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            <span>Guardando...</span>
          </>
        ) : (
          <>
            <Check className="h-3.5 w-3.5" />
            <span>{initialItem ? "Guardar Cambios" : "Registrar Elemento"}</span>
          </>
        )}
      </button>
    </div>
  );
}
