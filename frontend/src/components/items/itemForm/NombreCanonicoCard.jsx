import { RotateCcw, Pencil, AlertTriangle } from "lucide-react";

export default function NombreCanonicoCard({ form }) {
  const {
    isCheckingDuplicate,
    isManualNameEdit,
    setIsManualNameEdit,
    manualName,
    setManualName,
    effectiveName,
    canonicalGeneratedName,
    duplicateWarning,
  } = form;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <span>Nombre que se guardará en mostrador:</span>
          {isCheckingDuplicate && (
            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          )}
        </span>

        {/* Botón Switch para ajuste libre / escape hatch */}
        <button
          type="button"
          onClick={() => {
            if (!isManualNameEdit) {
              setManualName(effectiveName);
            }
            setIsManualNameEdit(!isManualNameEdit);
          }}
          className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-blue-600 hover:text-blue-800 cursor-pointer underline"
        >
          {isManualNameEdit ? (
            <>
              <RotateCcw className="h-3 w-3" />
              <span>Restaurar generador automático</span>
            </>
          ) : (
            <>
              <Pencil className="h-3 w-3" />
              <span>Ajustar texto manualmente</span>
            </>
          )}
        </button>
      </div>

      {isManualNameEdit ? (
        <input
          type="text"
          required
          value={manualName}
          onChange={(e) => setManualName(e.target.value)}
          placeholder="Escribe el nombre definitivo del producto..."
          className="rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none"
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-900 min-h-[34px] flex items-center">
          {canonicalGeneratedName ? (
            <span>{canonicalGeneratedName}</span>
          ) : (
            <span className="text-slate-400 font-medium italic">
              Completa los campos arriba para ver el nombre generado...
            </span>
          )}
        </div>
      )}

      {/* ALERTA DE DUPLICADO EN TIEMPO REAL */}
      {duplicateWarning && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 font-bold animate-in fade-in duration-100">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span>
              Ya existe un elemento idéntico activo: <strong>"{duplicateWarning.Nombre}"</strong>
            </span>
            <span className="block text-[11px] font-medium text-amber-800 mt-0.5">
              (ID: #{duplicateWarning.IdItem}
              {duplicateWarning.CodigoUbicacion ? ` · Gaveta: ${duplicateWarning.CodigoUbicacion}` : ""} · Stock actual: {duplicateWarning.StockActual} piezas)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
