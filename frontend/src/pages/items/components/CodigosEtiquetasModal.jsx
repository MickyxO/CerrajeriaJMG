import Ventana from "../../../components/common/Ventana";
import {
  AlertTriangle,
  Barcode,
  CheckCircle2,
  CheckSquare,
  Package,
  Printer,
  Search,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import Select from "../../../components/common/Select";
import EtiquetaProducto from "../../../components/etiquetas/EtiquetaProducto";
import PortalImpresionEtiquetas from "../../../components/etiquetas/PortalImpresionEtiquetas";
import {
  MAX_ETIQUETAS_IMPRESION,
  OPCIONES_FORMATO_ETIQUETA,
} from "../../../utils/codigoBarras";
import { useCodigosEtiquetasModal } from "../hooks/useCodigosEtiquetasModal";

export default function CodigosEtiquetasModal({
  items,
  setItems,
  confirm,
  preselectedItemId = null,
  onClose,
}) {
  const {
    busqueda,
    handleBusquedaChange,
    filtroCodigo,
    handleFiltroCodigoChange,
    resumen,
    productosFiltrados,
    productosVisibles,
    hayMasVisibles,
    mostrarMas,
    seleccionIds,
    seleccionSet,
    toggleSeleccion,
    seleccionarVisibles,
    limpiarSeleccion,
    validacionPorId,
    obtenerCantidadInput,
    cambiarCantidad,
    normalizarCantidad,
    igualarCantidadAStock,
    seleccionadosDetalle,
    excedeMaximoImpresion,
    haySeleccionBloqueada,
    puedeImprimir,
    formato,
    setFormato,
    mostrarPrecio,
    setMostrarPrecio,
    mostrarUbicacion,
    setMostrarUbicacion,
    itemPreview,
    isGenerating,
    errorMsg,
    resultadoMsg,
    trabajoImpresion,
    handleGenerarFaltantes,
    handleGenerarSeleccion,
    handleImprimir,
  } = useCodigosEtiquetasModal({
    items,
    setItems,
    confirm,
    preselectedItemId,
  });

  return (
    <>
      <Ventana
        etiqueta="Códigos y etiquetas"
        onCerrar={onClose}
        ocupado={isGenerating}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-2 sm:p-4 backdrop-blur-xs"
      >
        <div className="flex flex-col w-full max-w-5xl max-h-[94vh] sm:max-h-[90vh] rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Cabecera */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 sm:px-6 py-4 bg-white">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider text-blue-600">
                <Barcode className="h-3.5 w-3.5 shrink-0" />
                <span>Códigos internos e impresión</span>
              </span>
              <h2 className="mt-0.5 text-base sm:text-lg font-black text-slate-900">
                Códigos y etiquetas
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-bold text-emerald-700">
                  Con código: {resumen.conCodigo}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 font-bold text-slate-700">
                  Sin código: {resumen.sinCodigo}
                </span>
                <span className="text-[12px] font-medium text-slate-400">
                  ({resumen.total} productos físicos activos)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {resumen.sinCodigo > 0 && (
                <button
                  type="button"
                  onClick={handleGenerarFaltantes}
                  disabled={isGenerating}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl bg-blue-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isGenerating ? "Generando..." : `Generar los ${resumen.sinCodigo} que faltan`}
                  </span>
                </button>
              )}
              <button
                type="button"
                data-cerrar-ventana
                disabled={isGenerating}
                aria-label="Cerrar modal"
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Botón masivo en móvil */}
          {resumen.sinCodigo > 0 && (
            <div className="sm:hidden border-b border-slate-100 px-4 py-2.5 bg-slate-50/60">
              <button
                type="button"
                onClick={handleGenerarFaltantes}
                disabled={isGenerating}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isGenerating ? "Generando..." : `Generar los ${resumen.sinCodigo} que faltan`}
                </span>
              </button>
            </div>
          )}

          {/* Mensajes de estado */}
          {(errorMsg || resultadoMsg) && (
            <div className="px-4 sm:px-6 pt-3 flex flex-col gap-2">
              {errorMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{errorMsg}</span>
                </div>
              )}
              {resultadoMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{resultadoMsg}</span>
                </div>
              )}
            </div>
          )}

          {/* Cuerpo principal */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Columna izquierda: Buscador, filtros y lista */}
              <div className="lg:col-span-7 flex flex-col gap-3 min-w-0">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={busqueda}
                      onChange={(e) => handleBusquedaChange(e.target.value)}
                      placeholder="Buscar por nombre, código o ubicación..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 shrink-0">
                    {[
                      { id: "TODOS", label: "Todos" },
                      { id: "CON_CODIGO", label: "Con código" },
                      { id: "SIN_CODIGO", label: "Sin código" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleFiltroCodigoChange(tab.id)}
                        className={`rounded-lg px-2.5 py-1 text-[12px] font-bold cursor-pointer ${
                          filtroCodigo === tab.id
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "text-slate-600 hover:bg-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Barra de selección rápida */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={seleccionarVisibles}
                      disabled={productosVisibles.length === 0}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckSquare className="h-3.5 w-3.5 text-blue-600" />
                      <span>Seleccionar visibles</span>
                    </button>
                    {seleccionIds.length > 0 && (
                      <button
                        type="button"
                        onClick={limpiarSeleccion}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Limpiar ({seleccionIds.length})
                      </button>
                    )}
                  </div>

                  {seleccionadosDetalle.sinCodigoIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleGenerarSeleccion}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-[12px] font-extrabold text-white hover:bg-emerald-600 disabled:opacity-60 cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>
                        Generar códigos de la selección ({seleccionadosDetalle.sinCodigoIds.length})
                      </span>
                    </button>
                  )}
                </div>

                {/* Lista paginada por tandas */}
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                  {productosVisibles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-12 px-4 text-center">
                      <Package className="h-8 w-8 text-slate-300" />
                      <p className="text-xs font-bold text-slate-500">
                        No hay productos físicos que coincidan con el filtro
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-[46vh] overflow-y-auto divide-y divide-slate-100">
                      {productosVisibles.map((it) => {
                        const id = Number(it.IdItem ?? it.id_item);
                        const codigo = String(it.CodigoBarras ?? it.codigo_barras ?? "").trim();
                        const seleccionado = seleccionSet.has(id);
                        const validacion = validacionPorId.get(id);
                        const stockActual = Math.floor(Number(it.StockActual || 0));
                        const cantidadInput = obtenerCantidadInput(id);
                        const codigoInvalido = Boolean(codigo) && validacion && !validacion.ok;

                        return (
                          <div
                            key={id}
                            className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3 py-2.5 text-xs ${
                              seleccionado ? "bg-blue-50/60" : "hover:bg-slate-50"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleSeleccion(id)}
                              className="flex items-start gap-2.5 text-left w-full sm:w-auto sm:flex-1 min-w-0 cursor-pointer"
                            >
                              {seleccionado ? (
                                <CheckSquare className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                              ) : (
                                <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="font-bold text-slate-800 line-clamp-2 sm:truncate">
                                  {it.Nombre}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px]">
                                  {codigo ? (
                                    <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                      {codigo}
                                    </span>
                                  ) : (
                                    <span className="font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                                      Sin código
                                    </span>
                                  )}
                                  {it.CodigoUbicacion && (
                                    <span className="font-semibold text-slate-500">
                                      Ubic: {it.CodigoUbicacion}
                                    </span>
                                  )}
                                  <span className="text-slate-400">Stock: {stockActual}</span>
                                </div>
                                {codigoInvalido && (
                                  <div className="mt-1 inline-flex items-center gap-1 text-[12px] font-bold text-rose-600">
                                    <AlertTriangle className="h-3 w-3 shrink-0" />
                                    <span>{validacion.mensaje}</span>
                                  </div>
                                )}
                              </div>
                            </button>

                            {codigo && (
                              <div className="flex items-center justify-end sm:justify-start gap-1.5 shrink-0 pl-6 sm:pl-0 w-full sm:w-auto">
                                <label className="text-[12px] font-semibold text-slate-500">
                                  Cant.
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={100}
                                  step={1}
                                  value={cantidadInput}
                                  onChange={(e) => cambiarCantidad(id, e.target.value)}
                                  onBlur={() => normalizarCantidad(id)}
                                  className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                                />
                                {stockActual > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => igualarCantidadAStock(it)}
                                    title={`Igualar cantidad al stock actual (${stockActual})`}
                                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[12px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                                  >
                                    = Stock ({Math.min(100, stockActual)})
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {hayMasVisibles && (
                    <div className="border-t border-slate-100 bg-slate-50 p-2.5 text-center">
                      <button
                        type="button"
                        onClick={mostrarMas}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Mostrar más ({productosFiltrados.length - productosVisibles.length} restantes)
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Columna derecha: Opciones de impresión y vista previa real */}
              <div className="lg:col-span-5 flex flex-col gap-4 min-w-0">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Opciones de etiqueta
                  </h3>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">Formato de papel</label>
                    <Select
                      value={formato}
                      onValueChange={setFormato}
                      options={OPCIONES_FORMATO_ETIQUETA}
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mostrarPrecio}
                        onChange={(e) => setMostrarPrecio(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>Mostrar precio</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mostrarUbicacion}
                        onChange={(e) => setMostrarUbicacion(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>Mostrar ubicación</span>
                    </label>
                  </div>
                </div>

                {/* Vista previa real */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col items-center gap-2.5">
                  <div className="w-full flex items-center justify-between text-xs">
                    <span className="font-black uppercase tracking-wider text-slate-500">
                      Vista previa real
                    </span>
                    <span className="text-[12px] font-semibold text-slate-400">Módulo 0.25 mm</span>
                  </div>

                  {itemPreview ? (
                    <div className="w-full flex justify-center overflow-x-auto py-2 bg-slate-100 rounded-xl border border-slate-200">
                      <EtiquetaProducto
                        item={itemPreview}
                        formato={formato}
                        mostrarPrecio={mostrarPrecio}
                        mostrarUbicacion={mostrarUbicacion}
                        esPreview
                      />
                    </div>
                  ) : (
                    <div className="w-full py-8 text-center text-xs font-medium text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      Genera o selecciona un producto con código para ver la etiqueta
                    </div>
                  )}
                </div>

                {/* Resumen de impresión */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-600">Total de etiquetas a imprimir:</span>
                    <span
                      className={`text-sm font-black ${
                        excedeMaximoImpresion ? "text-rose-600" : "text-slate-900"
                      }`}
                    >
                      {seleccionadosDetalle.totalEtiquetas} / {MAX_ETIQUETAS_IMPRESION}
                    </span>
                  </div>

                  {excedeMaximoImpresion && (
                    <div className="text-[12px] font-bold text-rose-600">
                      El máximo por impresión es de {MAX_ETIQUETAS_IMPRESION} etiquetas.
                    </div>
                  )}

                  {haySeleccionBloqueada && (
                    <div className="text-[12px] font-bold text-rose-600">
                      Hay productos seleccionados cuyo código no se puede imprimir en este formato.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Pie */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-4 sm:px-6 py-3.5 bg-white">
            <button
              type="button"
              data-cerrar-ventana
              disabled={isGenerating}
              className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleImprimir}
              disabled={!puedeImprimir || isGenerating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-black text-white shadow-xs hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Printer className="h-4 w-4 shrink-0" />
              <span>
                Imprimir ({seleccionadosDetalle.totalEtiquetas})
              </span>
            </button>
          </div>
        </div>
      </Ventana>

      {/* Portal exclusivo para window.print() */}
      <PortalImpresionEtiquetas trabajo={trabajoImpresion} />
    </>
  );
}
