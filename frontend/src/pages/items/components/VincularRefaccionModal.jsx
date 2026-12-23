import Ventana from "../../../components/common/Ventana";
import { Wrench, Search, MapPin, Check, X, Star, Loader2, WifiOff, SearchX } from "lucide-react";
import { resumirCompatibilidades } from "../../../utils/compatibilidad";

export default function VincularRefaccionModal({
  vincularServicio,
  setVincularServicio,
  refaccionSeleccionada,
  setRefaccionSeleccionada,
  refaccionBusqueda,
  setRefaccionBusqueda,
  busquedaRefaccion,
  sugerenciasRefaccion,
  refaccionCantidad,
  setRefaccionCantidad,
  refaccionError,
  refaccionSuccess,
  isSavingRefaccion,
  handleGuardarRefaccionVinculada,
  handleConfirmarSalidaRefaccion,
  handleDesvincularRefaccion,
}) {
  const { resultados, frecuentes, cargando, cargandoFrecuentes, sinConexion, hayTexto } = busquedaRefaccion;
  const { brand: marcaSugerida, component: componenteSugerido, query: consultaSugerida } = sugerenciasRefaccion || {};

  const palabrasActivas = refaccionBusqueda.trim() ? refaccionBusqueda.trim().toLowerCase().split(/\s+/) : [];
  const esChipActivo = (palabra) => Boolean(palabra) && palabrasActivas.includes(palabra.toLowerCase());

  const alternarPalabra = (palabra) => {
    if (!palabra) return;
    const palabras = refaccionBusqueda.trim() ? refaccionBusqueda.trim().split(/\s+/) : [];
    const existe = palabras.some((p) => p.toLowerCase() === palabra.toLowerCase());
    if (existe) {
      setRefaccionBusqueda(palabras.filter((p) => p.toLowerCase() !== palabra.toLowerCase()).join(" "));
    } else {
      setRefaccionBusqueda([...palabras, palabra].join(" "));
    }
  };

  const listaVisible = hayTexto ? resultados : frecuentes;
  const mostrandoFrecuentes = !hayTexto && frecuentes.length > 0;
  const mostrandoCarga = hayTexto ? cargando && resultados.length === 0 : cargandoFrecuentes && frecuentes.length === 0;
  return (
    <Ventana
      etiqueta="Vincular refacción"
      onCerrar={() => setVincularServicio(null)}
      ocupado={isSavingRefaccion}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs"
    >
      <div className="flex flex-col w-full max-w-lg max-h-full rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header Pinned */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-6 py-3.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 shrink-0">
              <Wrench className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900 leading-tight truncate">
                Vincular Refacción a Servicio
              </h3>
              <p className="text-[12px] font-bold text-purple-700 truncate">
                Servicio: {vincularServicio.Nombre}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer shrink-0 ml-2" aria-label="Cerrar"
            title="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body Scrolleable */}
        <form onSubmit={handleGuardarRefaccionVinculada} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col gap-3.5 text-xs">
            <div className="rounded-2xl border border-purple-200 bg-purple-50/80 p-3 text-purple-950 flex flex-col gap-1 leading-relaxed">
              <div className="flex items-center gap-1.5 font-black text-purple-900">
                <Wrench className="h-4 w-4 text-purple-700 shrink-0" />
                <span>Salida Automática de Refacción en el POS</span>
              </div>
              <p className="text-[12px] font-medium text-purple-800">
                Al vincular una pieza física a este servicio, <strong>cada vez que lo agregues al ticket en mostrador (POS), la refacción se incluirá automáticamente con precio $0</strong> para descontar su existencia del almacén.
              </p>
            </div>

            {/* Refacción seleccionada o buscador */}
            {refaccionSeleccionada ? (
              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-purple-300 bg-purple-50/70 shadow-2xs">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-black uppercase text-purple-700 tracking-wider block">
                    Pieza / Refacción Vinculada:
                  </span>
                  <strong className="text-xs font-black text-slate-900 block truncate mt-0.5">
                    {refaccionSeleccionada.Nombre}
                  </strong>
                  <div className="flex items-center gap-2 mt-1 text-[12px] text-slate-600 font-semibold">
                    <span>Stock disponible: <strong className="text-slate-900">{refaccionSeleccionada.StockActual ?? 0} pzs</strong></span>
                    {refaccionSeleccionada.CodigoUbicacion && (
                      <span className="inline-flex items-center gap-0.5 bg-amber-100/90 text-amber-900 px-1.5 py-0.2 rounded-md border border-amber-200 text-[11px] font-black">
                        <MapPin className="h-2.5 w-2.5 text-amber-700" />
                        {refaccionSeleccionada.CodigoUbicacion}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRefaccionSeleccionada(null)}
                  className="text-xs text-purple-700 hover:text-purple-950 font-black underline cursor-pointer ml-3 shrink-0"
                >
                  Cambiar Pieza
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="font-bold text-slate-700">Buscar y Seleccionar Refacción Física:</label>

                {(marcaSugerida || componenteSugerido) && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50/70 px-2.5 py-1.5 text-[12px] font-semibold text-purple-900">
                    <span>Sugerencias:</span>
                    {marcaSugerida && (
                      <button
                        type="button"
                        onClick={() => alternarPalabra(marcaSugerida)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-black transition-colors cursor-pointer ${
                          esChipActivo(marcaSugerida)
                            ? "bg-purple-600 text-white hover:bg-purple-700"
                            : "bg-purple-200 text-purple-950 hover:bg-purple-300"
                        }`}
                      >
                        {esChipActivo(marcaSugerida) && <Check className="h-2.5 w-2.5" />}
                        {esChipActivo(marcaSugerida) ? marcaSugerida : `+ ${marcaSugerida}`}
                      </button>
                    )}
                    {componenteSugerido && (
                      <button
                        type="button"
                        onClick={() => alternarPalabra(componenteSugerido)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-black transition-colors cursor-pointer ${
                          esChipActivo(componenteSugerido)
                            ? "bg-purple-600 text-white hover:bg-purple-700"
                            : "bg-purple-200 text-purple-950 hover:bg-purple-300"
                        }`}
                      >
                        {esChipActivo(componenteSugerido) && <Check className="h-2.5 w-2.5" />}
                        {esChipActivo(componenteSugerido) ? componenteSugerido : `+ ${componenteSugerido}`}
                      </button>
                    )}
                  </div>
                )}

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder={
                      consultaSugerida
                        ? `Buscar refacción (ej. ${consultaSugerida})...`
                        : "Buscar forja, carcasa, chip o coordenada (ej. HON66, DD8)..."
                    }
                    value={refaccionBusqueda}
                    onChange={(e) => setRefaccionBusqueda(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:outline-none"
                  />
                  {refaccionBusqueda && (
                    <button
                      type="button"
                      onClick={() => setRefaccionBusqueda("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title="Limpiar búsqueda"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {sinConexion && hayTexto && (
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-amber-700">
                    <WifiOff className="h-3.5 w-3.5 shrink-0" />
                    <span>Sin respuesta del servidor: mostrando búsqueda local.</span>
                  </div>
                )}

                {mostrandoFrecuentes && (
                  <div className="flex items-center gap-1.5 text-[12px] font-extrabold text-slate-700 pt-0.5">
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    <span>Frecuentes para este servicio</span>
                  </div>
                )}

                {/* Lista scrolleable de refacciones */}
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                  {mostrandoCarga ? (
                    <div className="flex flex-col items-center justify-center py-7 text-slate-400">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <p className="mt-1.5 text-xs font-semibold">
                        {hayTexto ? "Buscando refacciones..." : "Cargando frecuentes..."}
                      </p>
                    </div>
                  ) : listaVisible.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-7 text-center text-slate-400">
                      {hayTexto ? <SearchX className="h-6 w-6 text-slate-300" /> : <Search className="h-6 w-6 text-slate-300" />}
                      <p className="mt-1.5 text-xs font-semibold">
                        {hayTexto
                          ? `No se encontraron refacciones con "${refaccionBusqueda}".`
                          : "Escribe para buscar una refacción física."}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {hayTexto
                          ? "Prueba con menos palabras o solo la marca o la pieza."
                          : "Se ignoran acentos y mayúsculas, y basta con que coincida una palabra."}
                      </p>
                    </div>
                  ) : (
                    <div className={`divide-y divide-slate-100 ${cargando ? "opacity-60" : ""}`}>
                      {listaVisible.map((part) => {
                        const compatResumen = resumirCompatibilidades(part.Compatibilidades, part.CompatibilidadMarca);
                        return (
                        <button
                          key={part.IdItem}
                          type="button"
                          onClick={() => setRefaccionSeleccionada(part)}
                          className="flex w-full items-center justify-between p-2.5 text-left hover:bg-purple-50/50 transition-colors cursor-pointer group"
                        >
                          <div className="min-w-0 flex-1 pr-2">
                            <strong className="text-xs font-bold text-slate-800 block truncate group-hover:text-purple-700">
                              {part.Nombre}
                            </strong>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                              {compatResumen && <span>{compatResumen}</span>}
                              {compatResumen && part.NombreCategoria && <span>·</span>}
                              {part.NombreCategoria && <span>{part.NombreCategoria}</span>}
                              {part.EsKit && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.2 font-bold text-amber-800">
                                  Kit
                                </span>
                              )}
                              {!part.EsKit && part.Vinculada && (
                                <span className="rounded bg-purple-100 px-1.5 py-0.2 font-bold text-purple-700">
                                  Vinculada
                                </span>
                              )}
                              {!part.Vinculada && part.VecesJuntos > 0 && (
                                <span className="rounded bg-purple-50 px-1.5 py-0.2 font-bold text-purple-700">
                                  {part.VecesJuntos} {part.VecesJuntos === 1 ? "venta" : "ventas"}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {part.CodigoUbicacion && (
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-black text-amber-800 border border-amber-200">
                                <MapPin className="h-2 w-2 text-amber-600" />
                                {part.CodigoUbicacion}
                              </span>
                            )}
                            <span
                              className={`text-[12px] font-black ${
                                Number(part.StockActual) <= 0 ? "text-rose-600" : "text-slate-700"
                              }`}
                            >
                              {part.StockActual ?? 0} pzs
                            </span>
                          </div>
                        </button>
                      );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Cantidad a descontar por servicio */}
            <div className="flex flex-col gap-1 pt-1 w-44">
              <label className="font-bold text-slate-700">Cantidad a descontar por servicio:</label>
              <input
                type="number"
                min="1"
                max="99"
                step="1"
                required
                value={refaccionCantidad}
                onChange={(e) => setRefaccionCantidad(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Acción secundaria opcional: Salida puntual inmediata */}
            {refaccionSeleccionada && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[12px]">
                <span className="text-slate-500">¿Deseas descontar stock inmediatamente ahora mismo?</span>
                <button
                  type="button"
                  disabled={isSavingRefaccion}
                  onClick={handleConfirmarSalidaRefaccion}
                  className="font-bold text-purple-700 hover:text-purple-900 hover:underline cursor-pointer"
                >
                  Registrar salida inmediata en Kardex
                </button>
              </div>
            )}
          </div>

          {/* Mensajes de error o éxito, siempre a la vista junto a los botones */}
          {refaccionError && (
            <div role="alert" className="shrink-0 border-t border-rose-200 bg-rose-50 px-5 py-3 text-sm font-bold text-rose-700 sm:px-6">
              {refaccionError}
            </div>
          )}
          {refaccionSuccess && (
            <div role="status" className="shrink-0 border-t border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-700 sm:px-6">
              {refaccionSuccess}
            </div>
          )}

          {/* Footer Pinned */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 sm:px-6 py-3 shrink-0">
            <div>
              {(vincularServicio.IdItemRefaccion || vincularServicio.id_item_refaccion) && (
                <button
                  type="button"
                  disabled={isSavingRefaccion}
                  onClick={handleDesvincularRefaccion}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Desvincular Refacción
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-cerrar-ventana
                className="rounded-xl bg-slate-200/80 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSavingRefaccion || !refaccionSeleccionada}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2 text-xs font-black text-white hover:bg-purple-700 active:scale-95 cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isSavingRefaccion ? (
                  <span>Guardando...</span>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Guardar Vinculación para POS</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Ventana>
  );
}
