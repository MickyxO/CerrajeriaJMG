import Ventana from "../../../components/common/Ventana";
import { formatMoney } from "../../../utils/formato";

export default function LightboxImagen({ setPreviewImage, previewImage, handleAddItemWithLinkedPart }) {
  return (
    <Ventana
      etiqueta="Vista previa de la imagen"
      onCerrar={() => setPreviewImage(null)}
      cerrarAlFondo
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-700/60 bg-slate-900 text-white shadow-2xl"
      >
        {/* Header del Lightbox */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="min-w-0 pr-4">
            <h3 className="text-base font-bold text-slate-100 truncate" title={previewImage.name}>
              {previewImage.name}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
              {previewImage.brand && (
                <span className="font-semibold text-blue-400">{previewImage.brand}</span>
              )}
              {previewImage.category && <span>· {previewImage.category}</span>}
              {previewImage.code && (
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs font-bold text-indigo-300 border border-indigo-500/30">
                  <svg className="h-3 w-3 text-indigo-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{previewImage.code}</span>
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white cursor-pointer"
            title="Cerrar (Esc)"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="6" />
            </svg>
          </button>
        </div>

        {/* Contenedor de la Imagen en Alta Resolución */}
        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-slate-950/60 p-4 sm:p-6">
          <img
            src={previewImage.src}
            alt={previewImage.name}
            className="max-h-[60vh] max-w-full rounded-xl object-contain drop-shadow-lg"
          />
        </div>

        {/* Footer con Información Clave y Acción Directa */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/90 px-5 py-3.5">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[11px] uppercase font-bold text-slate-400">Precio</span>
              <div className="text-xl font-black text-emerald-400">
                {formatMoney(previewImage.price)}
              </div>
            </div>
            {previewImage.stock !== undefined && (
              <div className="border-l border-slate-800 pl-4">
                <span className="text-[11px] uppercase font-bold text-slate-400">Stock Actual</span>
                <div className="text-sm font-bold text-slate-200">
                  {previewImage.stock} {previewImage.stock === 1 ? "pieza" : "piezas"}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-cerrar-ventana
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold text-slate-300 transition hover:bg-slate-700 cursor-pointer"
            >
              Cerrar
            </button>
            {previewImage.item && (
              <button
                type="button"
                onClick={() => {
                  handleAddItemWithLinkedPart(previewImage.item, 1);
                  setPreviewImage(null);
                }}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500 active:scale-95 cursor-pointer"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span>Agregar al Ticket</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Ventana>
  );
}
