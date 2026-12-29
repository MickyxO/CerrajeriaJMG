import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Minus,
  PackagePlus,
  Plus,
  Printer,
  ScanBarcode,
  Trash2,
  X,
} from "lucide-react";
import { formatMoney } from "../../utils/formato";
import BotonCamara from "../camara/BotonCamara";
import Ventana from "../common/Ventana";
import PortalImpresionEtiquetas from "../etiquetas/PortalImpresionEtiquetas";
import ItemFormModal from "../items/ItemFormModal";
import { useRecibirMercancia } from "./useRecibirMercancia";

function claseStockFinal(stockFinal) {
  return stockFinal <= 0 ? "text-rose-500" : "text-emerald-600";
}

function obtenerNombresUnicos(nombres) {
  const resultado = [];
  const vistos = new Set();
  for (const nombre of nombres || []) {
    const limpio = String(nombre ?? "").trim();
    if (!limpio) continue;
    const clave = limpio.replace(/\s+/g, " ").toLowerCase();
    if (!vistos.has(clave)) {
      vistos.add(clave);
      resultado.push(limpio);
    }
  }
  return resultado;
}

function formatearListaNombres(nombres) {
  if (nombres.length === 0) return "";
  if (nombres.length === 1) return nombres[0];
  if (nombres.length === 2) return `${nombres[0]} y ${nombres[1]}`;
  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}

export default function RecibirMercanciaModal({
  isOpen,
  onClose,
  articulos = [],
  user,
  itemInicial = null,
  comprasIniciales = null,
  onEntradaRegistrada,
  onProductoCreado,
}) {
  const {
    searchInputRef,
    handleCodigoDetectado,
    fechaHoy,
    busqueda,
    setBusqueda,
    resultadosBusqueda,
    handleSeleccionarResultado,
    handleKeyDownBuscador,
    renglonesCalculados,
    hayComprasEnEntrada,
    totales,
    ultimoEscaneado,
    resaltadoId,
    avisoEscaneo,
    limpiarAvisoEscaneo,
    cambiarCantidadInput,
    normalizarCantidadInput,
    incrementarCantidad,
    cambiarCostoInput,
    normalizarCostoInput,
    cambiarIncluirCompraLigada,
    quitarRenglon,
    cargandoCompras,
    esperandoComprasIniciales,
    errorCompras,
    reintentarCargarCompras,
    nota,
    setNota,
    imprimirAlRegistrar,
    setImprimirAlRegistrar,
    isSaving,
    errorServidor,
    resultado,
    handleRegistrar,
    handleNuevaEntrada,
    intentarCerrar,
    confirmModal,
    trabajoImpresion,
    showNuevoProductoModal,
    codigoNuevoProducto,
    categorias,
    cargandoCategorias,
    abrirNuevoProductoModal,
    cerrarNuevoProductoModal,
    handleProductoCreado,
    handleRecibirExistente,
  } = useRecibirMercancia({
    isOpen,
    onClose,
    articulos,
    user,
    itemInicial,
    comprasIniciales,
    onEntradaRegistrada,
    onProductoCreado,
  });

  if (!isOpen) return null;

  const nombreUsuario = user?.NombreCompleto || user?.Username || "Usuario";
  const hayBusqueda = busqueda.trim().length > 0;
  const clientesAvisados = obtenerNombresUnicos(
    (resultado?.avisos || []).map((a) => a?.Cliente)
  );

  return (
    <>
      <Ventana
        etiqueta="Recepción de mercancía"
        onCerrar={intentarCerrar}
        ocupado={isSaving}
        pantallaCompleta
        className="fixed inset-0 z-50 flex flex-col bg-white text-slate-900 overflow-hidden"
      >
        {/* CABECERA */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl truncate">
              Recepción de mercancía
            </h2>
            <p className="text-sm text-slate-500 truncate">
              Atiende: <span className="font-semibold text-slate-700">{nombreUsuario}</span> · {fechaHoy}
            </p>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            disabled={isSaving}
            aria-label="Cerrar recepción de mercancía"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* CUERPO */}
        {resultado ? (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 border border-emerald-200">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="mt-4 text-2xl font-extrabold text-slate-900">
              Entrada registrada
            </h3>
            <p className="mt-1 text-base font-semibold text-slate-600">
              {resultado.totalProductos} {resultado.totalProductos === 1 ? "producto" : "productos"} ·{" "}
              {resultado.totalPiezas} {resultado.totalPiezas === 1 ? "pieza" : "piezas"}
            </p>

            {clientesAvisados.length > 0 && (
              <p className="mt-2 text-sm font-semibold text-slate-600">
                Se anotó en la Agenda {clientesAvisados.length === 1 ? "avisarle" : "avisarles"} a{" "}
                {formatearListaNombres(clientesAvisados)}.
              </p>
            )}

            {(resultado.productosOmitidos > 0 || resultado.etiquetasTruncadas) && (
              <div className="mt-5 w-full max-w-md space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-900">
                {resultado.productosOmitidos > 0 && (
                  <p className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      {resultado.productosOmitidos} productos no tienen un código imprimible; genéralos en «Códigos y etiquetas».
                    </span>
                  </p>
                )}
                {resultado.etiquetasTruncadas && (
                  <p className="flex items-start gap-2">
                    <Printer className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>Se imprimieron solo las primeras 500 etiquetas.</span>
                  </p>
                )}
              </div>
            )}

            <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleNuevaEntrada}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-blue-700 active:scale-[0.99] cursor-pointer"
              >
                <PackagePlus className="h-4 w-4" />
                Nueva entrada
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[48px] flex-1 items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 active:scale-[0.99] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            {/* COLUMNA IZQUIERDA (~5/12) */}
            <section className="flex w-full shrink-0 flex-col gap-4 border-b border-slate-200 bg-slate-50/70 p-4 sm:p-5 lg:w-5/12 lg:overflow-y-auto lg:border-b-0 lg:border-r">
              {/* Buscador */}
              <div>
                <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <ScanBarcode className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-blue-600" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={busqueda}
                    disabled={showNuevoProductoModal}
                    onChange={(e) => setBusqueda(e.target.value)}
                    onKeyDown={handleKeyDownBuscador}
                    placeholder="Escanea el código o escribe el nombre…"
                    className="h-[54px] w-full rounded-2xl border-2 border-blue-600 bg-white pl-11 pr-10 text-[17px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:opacity-60"
                  />
                  {hayBusqueda && (
                    <button
                      type="button"
                      onClick={() => setBusqueda("")}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {!showNuevoProductoModal && (
                  <BotonCamara
                    onCodigo={handleCodigoDetectado}
                    continuo
                    titulo="Recibir con la cámara"
                    className="h-[54px] w-[54px]"
                  />
                )}
                </div>
                <p className="mt-1.5 text-sm text-slate-500">
                  {hayComprasEnEntrada
                    ? "Las piezas de tu lista ya están aquí. Escanea solo lo que venga de más."
                    : "Cada escaneo suma 1 pieza. Enter agrega si hay un solo resultado; si hay varios, elige de la lista."}
                </p>

                {/* Resultados de búsqueda */}
                {hayBusqueda && (
                  <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    {resultadosBusqueda.length === 0 ? (
                      <div className="px-4 py-4 text-center text-sm text-slate-500">
                        No hay productos con ese nombre
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {resultadosBusqueda.map((item) => (
                          <li key={item.IdItem}>
                            <button
                              type="button"
                              onClick={() => handleSeleccionarResultado(item)}
                              className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-blue-50/70 active:bg-blue-50 cursor-pointer"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-slate-900">
                                  {item.Nombre}
                                </p>
                                {item.CodigoUbicacion && (
                                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-500">
                                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate">{item.CodigoUbicacion}</span>
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                                Stock: {Number(item.StockActual ?? 0)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Tarjeta Último escaneado */}
              {ultimoEscaneado && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Último escaneado
                  </p>
                  <div className="mt-1.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-extrabold leading-snug text-slate-900 break-words">
                        {ultimoEscaneado.item.Nombre}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        {ultimoEscaneado.item.CodigoUbicacion && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2 py-0.5 text-xs font-semibold text-slate-700 border border-blue-100">
                            <MapPin className="h-3.5 w-3.5 text-blue-600" />
                            {ultimoEscaneado.item.CodigoUbicacion}
                          </span>
                        )}
                        <span className={`font-semibold ${claseStockFinal(ultimoEscaneado.stockFinal)}`}>
                          Quedará en {ultimoEscaneado.stockFinal} piezas
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-4xl font-black leading-none text-blue-600">
                        +{ultimoEscaneado.cantidad}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tres totales en fila */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-slate-200 bg-white p-3">
                  <p className="text-xs font-semibold text-slate-500">Productos</p>
                  <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                    {totales.totalProductos}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3">
                  <p className="text-xs font-semibold text-slate-500">Piezas</p>
                  <p className="mt-0.5 text-xl font-extrabold text-blue-600">
                    {totales.totalPiezas}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3 min-w-0">
                  <p className="text-xs font-semibold text-slate-500">Costo total</p>
                  <p className="mt-0.5 truncate text-lg font-extrabold text-slate-900 sm:text-xl">
                    {formatMoney(totales.costoTotal)}
                  </p>
                </div>
              </div>
            </section>

            {/* COLUMNA DERECHA (~7/12) */}
            <section className="flex w-full flex-1 flex-col bg-white p-4 sm:p-5 lg:w-7/12 lg:overflow-y-auto">
              {/* Aviso de escaneo */}
              {avisoEscaneo && (() => {
                const esNoEncontrado =
                  typeof avisoEscaneo === "object" && avisoEscaneo.tipo === "no-encontrado";
                const textoAviso =
                  typeof avisoEscaneo === "string" ? avisoEscaneo : avisoEscaneo.texto;
                return (
                  <div
                    role="status"
                    className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      <span className="break-words">{textoAviso}</span>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {esNoEncontrado && (
                        <button
                          type="button"
                          disabled={cargandoCategorias}
                          onClick={() => abrirNuevoProductoModal(avisoEscaneo.codigo)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                          {cargandoCategorias ? "Cargando…" : "Registrar producto nuevo"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={limpiarAvisoEscaneo}
                        className="min-h-[44px] shrink-0 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        Ignorar
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Aviso si falló la consulta de compras */}
              {errorCompras && renglonesCalculados.length > 0 && (
                <div
                  role="status"
                  className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-amber-800"
                >
                  <p className="min-w-0 flex-1 break-words">
                    No se pudo revisar la lista de compras. Si algo de esto está en Comprado, recíbelo desde Compras.
                  </p>
                  <button
                    type="button"
                    disabled={cargandoCompras}
                    onClick={reintentarCargarCompras}
                    className="shrink-0 py-1 underline underline-offset-2 hover:text-amber-950 disabled:opacity-50 cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              )}

              {/* Lista de renglones o estado vacío */}
              {renglonesCalculados.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <PackagePlus className="h-8 w-8" />
                  </div>
                  <p className="mt-3 text-base font-medium text-slate-500">
                    Escanea el primer producto que llegó.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {renglonesCalculados.map((r) => {
                    const resaltado = resaltadoId === r.idItem;
                    return (
                      <li
                        key={r.idItem}
                        className={`rounded-2xl border p-3.5 transition-colors duration-300 ${
                          resaltado
                            ? "border-emerald-300 bg-emerald-50"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          {/* Info producto (+ botón quitar arriba a la derecha en móvil) */}
                          <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-base font-bold text-slate-900 break-words">
                                  {r.item.Nombre}
                                </p>
                                {r.item.CodigoUbicacion && (
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                                    <MapPin className="h-3 w-3" />
                                    {r.item.CodigoUbicacion}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-sm font-medium text-slate-600">
                                Stock{" "}
                                <span
                                  className={
                                    r.stockAnterior <= 0
                                      ? "font-bold text-rose-500"
                                      : "font-bold text-slate-700"
                                  }
                                >
                                  {r.stockAnterior}
                                </span>{" "}
                                →{" "}
                                <span className={`font-bold ${claseStockFinal(r.stockFinal)}`}>
                                  {r.stockFinal}
                                </span>
                              </p>
                              {r.compraLigada && (
                                <label className="mt-1 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700 select-none">
                                  <input
                                    type="checkbox"
                                    checked={r.incluirCompraLigada}
                                    onChange={(e) =>
                                      cambiarIncluirCompraLigada(r.idItem, e.target.checked)
                                    }
                                    className="h-5 w-5 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                                  />
                                  <span className="min-w-0 break-words">
                                    Está en Comprado ({r.compraLigada.cantidad}). Al registrar sale de la lista.
                                  </span>
                                </label>
                              )}
                              {r.clientesAviso.length > 0 && (
                                <p className="mt-1 text-xs font-semibold text-amber-800 break-words">
                                  Pedido de {formatearListaNombres(r.clientesAviso)}. Al registrar se anota en la Agenda{" "}
                                  {r.clientesAviso.length === 1 ? "avisarle" : "avisarles"}.
                                </p>
                              )}
                              {r.cantidadCompradaAviso != null &&
                                r.cantidad < r.cantidadCompradaAviso && (
                                  <p className="mt-1 text-xs font-semibold text-amber-800 break-words">
                                    Compraste {r.cantidadCompradaAviso}. Lo que falta no se queda en la lista.
                                  </p>
                                )}
                            </div>

                            {/* Quitar (móvil: arriba a la derecha junto al nombre) */}
                            <button
                              type="button"
                              onClick={() => quitarRenglon(r.idItem)}
                              aria-label={`Quitar ${r.item.Nombre}`}
                              className="flex sm:hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Controles cantidad, costo y quitar (sm+) */}
                          <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
                            {/* Cantidad */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => incrementarCantidad(r.idItem, -1)}
                                disabled={r.cantidad <= 1}
                                aria-label={`Disminuir cantidad de ${r.item.Nombre}`}
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={r.cantidadInput}
                                onChange={(e) => cambiarCantidadInput(r.idItem, e.target.value)}
                                onBlur={() => normalizarCantidadInput(r.idItem)}
                                aria-label={`Cantidad de ${r.item.Nombre}`}
                                className="h-11 w-16 rounded-xl border border-slate-300 bg-white text-center text-base font-extrabold text-slate-900 focus:border-blue-600 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => incrementarCantidad(r.idItem, 1)}
                                aria-label={`Aumentar cantidad de ${r.item.Nombre}`}
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>

                            {/* Costo c/u */}
                            <label className="flex flex-col">
                              <span className="text-[12px] font-semibold text-slate-500">
                                Costo c/u
                              </span>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={r.costoInput}
                                onChange={(e) => cambiarCostoInput(r.idItem, e.target.value)}
                                onBlur={() => normalizarCostoInput(r.idItem)}
                                aria-label={`Costo unitario de ${r.item.Nombre}`}
                                className="h-11 w-24 rounded-xl border border-slate-300 bg-white px-2.5 text-right text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                              />
                            </label>

                            {/* Quitar (sm+) */}
                            <button
                              type="button"
                              onClick={() => quitarRenglon(r.idItem)}
                              aria-label={`Quitar ${r.item.Nombre}`}
                              className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* ERROR DEL SERVIDOR */}
        {!resultado && errorServidor && (
          <div
            role="alert"
            className="shrink-0 border-t border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 sm:px-6"
          >
            {errorServidor}
          </div>
        )}

        {/* PIE FIJO */}
        {!resultado && (
          <footer className="shrink-0 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
                <input
                  type="text"
                  maxLength={200}
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Nota o proveedor (opcional)"
                  className="h-11 w-full shrink-0 sm:flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <label className="flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-2 text-sm font-semibold text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={imprimirAlRegistrar}
                    onChange={(e) => setImprimirAlRegistrar(e.target.checked)}
                    className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span>Imprimir etiquetas de lo recibido</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleRegistrar}
                disabled={
                  renglonesCalculados.length === 0 || isSaving || esperandoComprasIniciales
                }
                className="flex h-[52px] w-full shrink-0 items-center justify-center rounded-2xl bg-blue-600 px-6 text-base font-extrabold text-white shadow-xs hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 lg:w-auto cursor-pointer"
              >
                {isSaving
                  ? "Registrando…"
                  : `Registrar entrada · ${totales.totalPiezas} ${totales.totalPiezas === 1 ? "pieza" : "piezas"}`}
              </button>
            </div>
          </footer>
        )}
      </Ventana>

      {confirmModal}
      <ItemFormModal
        isOpen={showNuevoProductoModal}
        onClose={cerrarNuevoProductoModal}
        initialItem={null}
        categorias={categorias}
        onSaveSuccess={handleProductoCreado}
        itemsList={articulos}
        onRecibirExistente={handleRecibirExistente}
        codigoBarrasInicial={codigoNuevoProducto}
        stockLoRecibe
        zIndexClase="z-[60]"
      />
      <PortalImpresionEtiquetas trabajo={trabajoImpresion} />
    </>
  );
}
