import Ventana from "../../../components/common/Ventana";
import { Package, Search, X, Check, Star, Loader2, WifiOff, SearchX, Car, Barcode } from "lucide-react";
import { formatMoney } from "../../../utils/formato";
import { resumirCompatibilidades } from "../../../utils/compatibilidad";
import SelectorVehiculo from "./SelectorVehiculo";

function TarjetaRefaccion({ item, onSelect, mostrarVeces }) {
  const isLowStock = item.StockActual > 0 && item.StockActual <= 2;
  const isZeroStock = item.StockActual <= 0;
  const compatResumen = resumirCompatibilidades(item.Compatibilidades, item.CompatibilidadMarca);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs transition-all hover:border-indigo-400 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-1.5">
          <strong className="text-xs font-bold text-slate-800 leading-snug">{item.Nombre}</strong>
          <span className="text-[12px] font-semibold text-slate-400">{formatMoney(item.PrecioVenta)}</span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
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

          {item.CoincidenciaCodigoBarras && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-blue-100 px-1.5 py-0.5 font-bold text-blue-800">
              <Barcode className="h-3 w-3" />
              Código exacto
            </span>
          )}

          {item.CompatibleVehiculo && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">
              <Car className="h-3 w-3" />
              Compatible
            </span>
          )}

          {compatResumen && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-600 font-medium">{compatResumen}</span>
          )}

          {item.CodigoUbicacion && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-slate-500">{item.CodigoUbicacion}</span>
          )}

          {item.EsKit && (
            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">
              Kit del servicio{item.CantidadKit > 1 ? ` (x${item.CantidadKit})` : ""}
            </span>
          )}

          {!item.EsKit && item.Vinculada && (
            <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 font-bold text-indigo-700">Vinculada al servicio</span>
          )}
          {mostrarVeces && !item.Vinculada && item.VecesJuntos > 0 && (
            <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700">
              Vendida {item.VecesJuntos} {item.VecesJuntos === 1 ? "vez" : "veces"} con este servicio
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect(item)}
        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 active:scale-95 cursor-pointer"
      >
        <span>Vincular (Descontar 1 pza)</span>
      </button>
    </div>
  );
}

export default function ModalVincularRefaccion({
  vincularModal,
  setVincularModal,
  busqueda,
  handleSelectRefaccionToLink,
  cerrarVincularModal,
  vehiculoState,
}) {
  const { resultados, frecuentes, cargando, cargandoFrecuentes, sinConexion, hayTexto } = busqueda;
  const { detectedBrand, detectedModel, detectedYear, detectedComponent, suggestedQuery, searchQuery } = vincularModal;

  const setTexto = (valor) => setVincularModal((prev) => ({ ...prev, searchQuery: valor }));
  const palabrasActivas = searchQuery.trim() ? searchQuery.trim().toLowerCase().split(/\s+/) : [];
  const esChipActivo = (palabra) => Boolean(palabra) && palabrasActivas.includes(palabra.toLowerCase());

  // Los chips de contexto activan o quitan la palabra en la búsqueda (nunca filtran por sí solos).
  const alternarPalabra = (palabra) => {
    if (!palabra) return;
    const palabras = searchQuery.trim() ? searchQuery.trim().split(/\s+/) : [];
    const existe = palabras.some((p) => p.toLowerCase() === palabra.toLowerCase());
    if (existe) {
      setTexto(palabras.filter((p) => p.toLowerCase() !== palabra.toLowerCase()).join(" "));
    } else {
      setTexto([...palabras, palabra].join(" "));
    }
  };

  const etiquetaVehiculoDetectado = [detectedBrand, detectedModel, detectedYear].filter(Boolean).join(" ");
  const vehiculoSugeridoYaAplicado =
    Boolean(detectedBrand) &&
    vehiculoState?.vehiculo?.marca?.toLowerCase() === detectedBrand.toLowerCase() &&
    (!detectedModel || vehiculoState?.vehiculo?.modelo?.toLowerCase() === detectedModel.toLowerCase()) &&
    (!detectedYear || String(vehiculoState?.vehiculo?.anio || "") === String(detectedYear));

  const listaVisible = hayTexto ? resultados : frecuentes;
  const mostrandoFrecuentes = !hayTexto && frecuentes.length > 0;
  const mostrandoCarga = hayTexto ? cargando && resultados.length === 0 : cargandoFrecuentes && frecuentes.length === 0;

  return (
    <Ventana
      etiqueta="Vincular refacción"
      onCerrar={cerrarVincularModal}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 shadow-xs">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Vincular Refacción / Salida de Inventario</h3>
              <p className="text-xs text-slate-500">
                Servicio: <span className="font-bold text-purple-700">{vincularModal.serviceName}</span>
                {vincularModal.serviceNote && <span> ({vincularModal.serviceNote})</span>}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sugerencias detectadas del servicio (pueden prellenar el selector de vehículo o el texto) */}
        {(etiquetaVehiculoDetectado || detectedComponent) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-xs font-semibold text-indigo-900">
            <span>Sugerencias del servicio:</span>
            {etiquetaVehiculoDetectado && vehiculoState && (
              <button
                type="button"
                onClick={() => {
                  if (vehiculoSugeridoYaAplicado) {
                    vehiculoState.limpiarVehiculo();
                  } else {
                    vehiculoState.aplicarSugerencia({
                      marca: detectedBrand,
                      modelo: detectedModel,
                      anio: detectedYear,
                    });
                  }
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-black transition-colors cursor-pointer ${
                  vehiculoSugeridoYaAplicado
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-blue-100 text-blue-900 hover:bg-blue-200"
                }`}
                title="Prellenar el selector de vehículo de esta venta"
              >
                <Car className="h-3 w-3" />
                {vehiculoSugeridoYaAplicado ? etiquetaVehiculoDetectado : `Vehículo: ${etiquetaVehiculoDetectado}`}
              </button>
            )}
            {detectedBrand && (
              <button
                type="button"
                onClick={() => alternarPalabra(detectedBrand)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-black transition-colors cursor-pointer ${
                  esChipActivo(detectedBrand)
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "bg-indigo-200 text-indigo-950 hover:bg-indigo-300"
                }`}
              >
                {esChipActivo(detectedBrand) && <Check className="h-3 w-3" />}
                {esChipActivo(detectedBrand) ? detectedBrand : `+ ${detectedBrand}`}
              </button>
            )}
            {detectedComponent && (
              <button
                type="button"
                onClick={() => alternarPalabra(detectedComponent)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-black transition-colors cursor-pointer ${
                  esChipActivo(detectedComponent)
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "bg-indigo-200 text-indigo-950 hover:bg-indigo-300"
                }`}
              >
                {esChipActivo(detectedComponent) && <Check className="h-3 w-3" />}
                {esChipActivo(detectedComponent) ? detectedComponent : `+ ${detectedComponent}`}
              </button>
            )}
          </div>
        )}

        {/* Selector de vehículo opcional (recordado durante la venta actual) */}
        {vehiculoState && (
          <div className="mt-3">
            <SelectorVehiculo
              compacto
              vehiculo={vehiculoState.vehiculo}
              marcas={vehiculoState.marcas}
              modelosSugeridos={vehiculoState.modelosSugeridos}
              onChangeMarca={vehiculoState.setMarca}
              onChangeModelo={vehiculoState.setModelo}
              onChangeAnio={vehiculoState.setAnio}
              onLimpiar={vehiculoState.limpiarVehiculo}
            />
          </div>
        )}

        {/* Buscador dentro del Modal */}
        <div className="relative mt-3">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            autoFocus
            className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-2.5 pr-10 !pl-10 text-sm font-semibold text-slate-800 placeholder-slate-400 shadow-xs focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 focus:outline-none"
            placeholder={suggestedQuery ? `Buscar refacción (ej. ${suggestedQuery})...` : "Buscar refacción por nombre, marca, código de barras o coordenada..."}
            value={searchQuery}
            onChange={(e) => setTexto(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setTexto("")}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {sinConexion && hayTexto && (
          <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-amber-700">
            <WifiOff className="h-3.5 w-3.5" />
            Sin respuesta del servidor: mostrando búsqueda local.
          </div>
        )}

        {/* Lista de Refacciones */}
        <div className="mt-3 flex-1 overflow-y-auto pr-1">
          {mostrandoFrecuentes && (
            <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
              <Star className="h-3.5 w-3.5 text-amber-500" />
              Kit y frecuentes para este servicio
            </div>
          )}

          {mostrandoCarga ? (
            <div className="flex h-44 flex-col items-center justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
              <p className="mt-1.5 text-xs font-semibold">
                {hayTexto ? "Buscando refacciones..." : "Cargando frecuentes..."}
              </p>
            </div>
          ) : listaVisible.length === 0 ? (
            <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
              {hayTexto ? <SearchX className="h-8 w-8 text-slate-300" /> : <Search className="h-8 w-8 text-slate-300" />}
              <p className="mt-1.5 text-xs font-semibold">
                {hayTexto ? "No se encontraron refacciones con esos criterios." : "Escribe o selecciona un vehículo para buscar una refacción."}
              </p>
              <p className="text-[12px] text-slate-400">
                {hayTexto
                  ? "Prueba con menos palabras o limpia el filtro de vehículo."
                  : "Se ignoran acentos y mayúsculas, y basta con que coincida una palabra."}
              </p>
            </div>
          ) : (
            <div className={`grid grid-cols-1 gap-2 sm:grid-cols-2 ${cargando ? "opacity-60" : ""}`}>
              {listaVisible.map((item) => (
                <TarjetaRefaccion key={item.IdItem} item={item} onSelect={handleSelectRefaccionToLink} mostrarVeces />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="flex items-start gap-1.5">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span>
              La pieza se agregará al ticket con <strong>$0.00</strong> para no alterar el precio acordado, y su stock se descontará al cobrar.
            </span>
          </span>
          <button
            type="button"
            data-cerrar-ventana
            className="ml-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </Ventana>
  );
}
