import Ventana from "../../../components/common/Ventana";
export default function ModalDesperdicio({
  setShowDesperdicioModal,
  setDesperdicioItem,
  setDesperdicioSearch,
  setDesperdicioError,
  desperdicioItem,
  desperdicioSearch,
  articulosParaDesperdicio,
  setDesperdicioCantidad,
  desperdicioCantidad,
  setDesperdicioMotivo,
  desperdicioMotivo,
  desperdicioOtroMotivo,
  setDesperdicioOtroMotivo,
  desperdicioError,
  isSavingDesperdicio,
  handleSaveDesperdicio,
}) {
  const cerrar = () => {
    setShowDesperdicioModal(false);
    setDesperdicioItem(null);
    setDesperdicioSearch("");
    setDesperdicioError("");
  };

  return (
    <Ventana
      etiqueta="Registrar material desperdiciado"
      onCerrar={cerrar}
      ocupado={isSavingDesperdicio}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="flex w-full max-w-lg flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl max-h-full overflow-hidden">
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800">
                Registrar Material Desperdiciado
              </h3>
              <p className="text-[12px] text-slate-500 font-medium">
                Descuenta del inventario llaves mordidas, forjas rotas o garantías
              </p>
            </div>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer" aria-label="Cerrar"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 mt-3 flex flex-col gap-3">
          {/* 1. Selector de Artículo */}
          {!desperdicioItem ? (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-600">
                Buscar pieza o llave desperdiciada:
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Buscar por código (R1, MG1, X24...) o nombre..."
                  value={desperdicioSearch}
                  onChange={(e) => setDesperdicioSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                />
                <svg className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>

              {/* Lista de resultados */}
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
                {articulosParaDesperdicio.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No se encontraron artículos físicos con ese criterio.
                  </div>
                ) : (
                  articulosParaDesperdicio.map((art) => (
                    <button
                      key={art.IdItem}
                      type="button"
                      onClick={() => {
                        setDesperdicioItem(art);
                        setDesperdicioError("");
                      }}
                      className="w-full flex items-center justify-between p-2.5 text-left hover:bg-amber-50/80 transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0 pr-2">
                        <strong className="block text-xs font-bold text-slate-800 truncate group-hover:text-amber-800">
                          {art.Nombre}
                        </strong>
                        <span className="text-[11px] text-slate-500">
                          {art.NombreCategoria}
                          {art.CompatibilidadMarca ? ` · ${art.CompatibilidadMarca}` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {art.CodigoUbicacion && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100/70 px-1.5 py-0.5 text-[11px] font-black text-amber-800">
                            <svg className="h-2.5 w-2.5 text-amber-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                            <span>{art.CodigoUbicacion}</span>
                          </span>
                        )}
                        <span className="text-xs font-bold text-slate-700">
                          Stock: {art.StockActual ?? 0}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : (
            /* Artículo Seleccionado */
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3 flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <span className="text-[11px] font-black text-amber-800 uppercase tracking-wider">
                  Artículo Seleccionado
                </span>
                <strong className="block text-sm font-bold text-slate-900 truncate">
                  {desperdicioItem.Nombre}
                </strong>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-600">
                  <span>Stock actual: <strong>{desperdicioItem.StockActual ?? 0}</strong></span>
                  {desperdicioItem.CodigoUbicacion && (
                    <span>· Ubic: <strong>{desperdicioItem.CodigoUbicacion}</strong></span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDesperdicioItem(null)}
                className="shrink-0 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-rose-600 cursor-pointer"
              >
                Cambiar
              </button>
            </div>
          )}

          {/* 2. Cantidad */}
          {desperdicioItem && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-600">
                Cantidad a descontar:
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDesperdicioCantidad((q) => Math.max(1, q - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-base font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max={desperdicioItem.StockActual ? Number(desperdicioItem.StockActual) : 999}
                  value={desperdicioCantidad}
                  onChange={(e) => setDesperdicioCantidad(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="h-10 w-24 rounded-xl border border-slate-300 text-center text-sm font-black text-slate-800 focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setDesperdicioCantidad((q) => q + 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-base font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
                >
                  +
                </button>
                <div className="flex items-center gap-1.5 ml-2">
                  {[1, 2, 5].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDesperdicioCantidad(preset)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        desperdicioCantidad === preset
                          ? "bg-amber-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {preset} pza{preset > 1 ? "s" : ""}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. Motivo del desperdicio */}
          {desperdicioItem && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-600">
                Motivo del desperdicio:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { id: "Corte fallido / Llave mordida", label: "Corte fallido / Llave mordida", icon: "✂️" },
                  { id: "Garantía de cliente (no abrió la chapa)", label: "Garantía cliente (no abrió)", icon: "🔄" },
                  { id: "Pieza / forja con defecto de fábrica", label: "Defecto de fábrica", icon: "⚠️" },
                  { id: "Otro", label: "Otro motivo...", icon: "✏️" },
                ].map((mot) => (
                  <button
                    key={mot.id}
                    type="button"
                    onClick={() => setDesperdicioMotivo(mot.id)}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-bold transition-all cursor-pointer ${
                      desperdicioMotivo === mot.id
                        ? "border-amber-500 bg-amber-50/80 text-amber-900 shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span>{mot.icon}</span>
                    <span className="truncate">{mot.label}</span>
                  </button>
                ))}
              </div>

              {desperdicioMotivo === "Otro" && (
                <input
                  type="text"
                  placeholder="Escribe el motivo detallado..."
                  value={desperdicioOtroMotivo}
                  onChange={(e) => setDesperdicioOtroMotivo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                />
              )}
            </div>
          )}

        </div>

        {desperdicioError && (
          <div role="alert" className="mt-3 shrink-0 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-sm font-bold text-rose-700">
            {desperdicioError}
          </div>
        )}

        {/* Footer / Acciones */}
        <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            data-cerrar-ventana
            className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!desperdicioItem || isSavingDesperdicio}
            onClick={handleSaveDesperdicio}
            className="rounded-xl bg-amber-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
          >
            <span>🗑️</span>
            <span>{isSavingDesperdicio ? "Registrando..." : "Confirmar Desperdicio"}</span>
          </button>
        </div>
      </div>
    </Ventana>
  );
}
