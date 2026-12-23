import { useState } from "react";
import { Search, X, MapPin, Car } from "lucide-react";
import BotonCamara from "../../../components/camara/BotonCamara";
import SelectorVehiculo from "./SelectorVehiculo";

export default function BuscadorOmnibox({
  searchInputRef,
  searchByCoordinateOnly,
  subCategoriaId,
  subCategoriaActivaNombre,
  searchQuery,
  setSearchQuery,
  setActiveFastKeySubmenu,
  setSearchByCoordinateOnly,
  vehiculoState,
  onEnter,
  onCodigoCamara,
}) {
  const [mostrarVehiculo, setMostrarVehiculo] = useState(false);
  const hayVehiculo = Boolean(vehiculoState?.hayVehiculo);
  const panelVehiculoAbierto = mostrarVehiculo || hayVehiculo;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
          <Search className="h-4 w-4" />
        </div>
        <input
          ref={searchInputRef}
          type="text"
          className={`w-full rounded-2xl border py-3 pr-28 sm:pr-56 !pl-11 text-sm font-semibold text-slate-800 placeholder-slate-400 shadow-xs transition-all focus:outline-none ${
            searchByCoordinateOnly
              ? "border-indigo-400 bg-indigo-50/40 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              : "border-slate-300/90 bg-slate-50/70 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
          }`}
          placeholder={
            searchByCoordinateOnly
              ? subCategoriaId !== null && subCategoriaActivaNombre
                ? `Filtrar por coordenada en ${subCategoriaActivaNombre}...`
                : "Filtrar solo por coordenada física (ej. DD8, A1)..."
              : subCategoriaId !== null && subCategoriaActivaNombre
              ? `Buscar en ${subCategoriaActivaNombre}...`
              : "Buscar producto, código de barras, coordenada (DD8) o marca... · F2"
          }
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (e.target.value) setActiveFastKeySubmenu(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.ctrlKey && !e.altKey && !e.metaKey) {
              if (onEnter && searchQuery.trim()) {
                e.preventDefault();
                onEnter(e);
              }
              return;
            }
            if (e.key === "Escape") {
              if (searchQuery) {
                e.preventDefault();
                setSearchQuery("");
              }
            }
          }}
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-2 gap-1.5">
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                if (!("ontouchstart" in window || navigator.maxTouchPoints > 0)) {
                  searchInputRef.current?.focus();
                }
              }}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg transition-colors"
              title="Borrar búsqueda"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {vehiculoState && (
            <button
              type="button"
              onClick={() => setMostrarVehiculo((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs select-none ${
                hayVehiculo
                  ? "bg-blue-600 text-white shadow-blue-200 ring-2 ring-blue-300 active:scale-95"
                  : mostrarVehiculo
                  ? "bg-blue-100 text-blue-800 active:scale-95"
                  : "bg-slate-200/90 text-slate-700 hover:bg-slate-300 hover:text-slate-900 active:scale-95"
              }`}
              title="Filtrar por vehículo (marca, modelo y año)"
            >
              <Car className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Vehículo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchByCoordinateOnly((prev) => !prev);
              if (!("ontouchstart" in window || navigator.maxTouchPoints > 0)) {
                searchInputRef.current?.focus();
              }
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs select-none ${
              searchByCoordinateOnly
                ? "bg-indigo-600 text-white shadow-indigo-200 ring-2 ring-indigo-300 active:scale-95"
                : "bg-slate-200/90 text-slate-700 hover:bg-slate-300 hover:text-slate-900 active:scale-95"
            }`}
            title={
              searchByCoordinateOnly
                ? "Modo coordenada activo: buscando exclusivamente por ubicación física. Clic para volver a búsqueda general."
                : "Activar búsqueda exclusiva por coordenada física (ej. DD8, A1)"
            }
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Coordenada</span>
          </button>
        </div>
      </div>

      {onCodigoCamara && <BotonCamara onCodigo={onCodigoCamara} continuo titulo="Agregar con la cámara" />}
      </div>

      {vehiculoState && panelVehiculoAbierto && (
        <SelectorVehiculo
          compacto
          vehiculo={vehiculoState.vehiculo}
          marcas={vehiculoState.marcas}
          modelosSugeridos={vehiculoState.modelosSugeridos}
          onChangeMarca={vehiculoState.setMarca}
          onChangeModelo={vehiculoState.setModelo}
          onChangeAnio={vehiculoState.setAnio}
          onLimpiar={() => {
            vehiculoState.limpiarVehiculo();
            setMostrarVehiculo(false);
          }}
        />
      )}
    </div>
  );
}
