import { formatMoney } from "../../../utils/formato";

export default function ModalVincularRefaccion({ vincularModal, setVincularModal, articulosParaVincular, handleSelectRefaccionToLink }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 shadow-xs">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">
                Vincular Refacción / Salida de Inventario
              </h3>
              <p className="text-xs text-slate-500">
                Servicio: <span className="font-bold text-purple-700">{vincularModal.serviceName}</span>
                {vincularModal.serviceNote && (
                  <span> ({vincularModal.serviceNote})</span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setVincularModal({
                isOpen: false,
                serviceKey: null,
                serviceName: "",
                serviceNote: "",
                searchQuery: "",
                detectedBrand: "",
                detectedComponent: "",
              })
            }
            className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Banner de Detección Contextual por Regex */}
        {(vincularModal.detectedBrand || vincularModal.detectedComponent) && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-xs font-semibold text-indigo-900">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-black text-white">
              ✓
            </span>
            <span>
              Contexto detectado automáticamente:{" "}
              {vincularModal.detectedBrand && (
                <strong className="rounded bg-indigo-200 px-1.5 py-0.5 text-indigo-950 font-black">
                  {vincularModal.detectedBrand}
                </strong>
              )}
              {vincularModal.detectedComponent && (
                <span className="ml-1">
                  (Tipo: <strong className="font-black text-indigo-950">{vincularModal.detectedComponent}</strong>)
                </span>
              )}
            </span>
          </div>
        )}

        {/* Buscador dentro del Modal */}
        <div className="relative mt-3">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-2.5 pr-10 !pl-10 text-sm font-semibold text-slate-800 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 focus:outline-none"
            placeholder="Buscar refacción por nombre, marca (ej. Honda) o código..."
            value={vincularModal.searchQuery}
            onChange={(e) => setVincularModal((prev) => ({ ...prev, searchQuery: e.target.value }))}
          />
          {vincularModal.searchQuery && (
            <button
              type="button"
              onClick={() => setVincularModal((prev) => ({ ...prev, searchQuery: "" }))}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* Lista de Refacciones encontradas */}
        <div className="mt-3 flex-1 overflow-y-auto pr-1">
          {articulosParaVincular.length === 0 ? (
            <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
              <svg className="h-8 w-8 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <p className="mt-1.5 text-xs font-semibold">
                No se encontraron refacciones con "{vincularModal.searchQuery}".
              </p>
              <p className="text-[11px] text-slate-400">
                Prueba borrando el texto de búsqueda para ver todas las piezas disponibles.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {articulosParaVincular.map((item) => {
                const isLowStock = item.StockActual > 0 && item.StockActual <= 2;
                const isZeroStock = item.StockActual <= 0;

                return (
                  <div
                    key={item.IdItem}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs transition-all hover:border-indigo-400 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <strong className="text-xs font-bold text-slate-800 leading-snug">
                          {item.Nombre}
                        </strong>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {formatMoney(item.PrecioVenta)}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                        {/* Stock Pill */}
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-bold ${
                            isZeroStock
                              ? "bg-rose-100 text-rose-700"
                              : isLowStock
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {isZeroStock ? `Stock: ${item.StockActual} (Agotado)` : `Stock: ${item.StockActual}`}
                        </span>

                        {/* Marca */}
                        {item.CompatibilidadMarca && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600 font-medium">
                            {item.CompatibilidadMarca}
                          </span>
                        )}

                        {/* Coordenada Física */}
                        {item.CodigoUbicacion && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-slate-500">
                            {item.CodigoUbicacion}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectRefaccionToLink(item)}
                      className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 active:scale-95 cursor-pointer"
                    >
                      <span>Vincular (Descontar 1 pza)</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>
            💡 La pieza se agregará al ticket con <strong>$0.00</strong> para no alterar el precio acordado, y su stock se descontará al cobrar.
          </span>
          <button
            type="button"
            onClick={() =>
              setVincularModal({
                isOpen: false,
                serviceKey: null,
                serviceName: "",
                serviceNote: "",
                searchQuery: "",
                detectedBrand: "",
                detectedComponent: "",
              })
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
