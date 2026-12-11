import { MapPin, Barcode } from "lucide-react";
import Select from "../../common/Select";

export default function CategoriaPreciosSection({ form }) {
  const {
    activeTab,
    idCategoria,
    setIdCategoria,
    categoriasFiltradas,
    codigoUbicacion,
    setCodigoUbicacion,
    codigoBarras,
    setCodigoBarras,
    ubicacionesExistentes,
    activo,
    setActivo,
    precioVenta,
    setPrecioVenta,
    costoReferencia,
    setCostoReferencia,
  } = form;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Categoría del Sistema *</label>
          <Select
            required
            placeholder="-- Selecciona Categoría --"
            value={idCategoria}
            onChange={(e) => setIdCategoria(e.target.value)}
            options={categoriasFiltradas.map((c) => ({
              value: c.IdCategoria ?? c.id_categoria,
              label: c.NombreCategoria ?? c.nombre,
            }))}
          />
        </div>

        {/* Coordenada de Ubicación (Solo Físicos) */}
        {activeTab !== "SERVICIO" ? (
          <div className="flex flex-col gap-1">
            <label className="inline-flex items-center gap-1 font-bold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>Coordenada (Rack / Gaveta)</span>
              <span className="text-[10px] text-slate-400 font-normal">(Opcional)</span>
            </label>
            <input
              type="text"
              list="lista-ubicaciones-items"
              placeholder="Ej. B5, E6, 10A..."
              value={codigoUbicacion}
              onChange={(e) => setCodigoUbicacion(e.target.value.toUpperCase())}
              className="rounded-xl border border-amber-300 bg-amber-50/50 px-3 py-2 text-xs font-black text-amber-950 focus:border-blue-500 focus:bg-white focus:outline-none uppercase"
            />
            <datalist id="lista-ubicaciones-items">
              {ubicacionesExistentes.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <label className="font-bold text-slate-700">Estado de Operación</label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                id="activo-check-service"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
                className="h-4 w-4 rounded-md text-blue-600"
              />
              <label htmlFor="activo-check-service" className="cursor-pointer">
                Servicio Activo en mostrador
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Código de barras (Enter del lector USB no envía el formulario) */}
      <div className="flex flex-col gap-1">
        <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
          <Barcode className="h-3.5 w-3.5 text-slate-600 shrink-0" />
          <span>Código de barras</span>
          <span className="text-[10px] text-slate-400 font-normal">(Opcional · compatible con lector USB)</span>
        </label>
        <input
          type="text"
          placeholder="Escanea con el lector o escribe el código de barras..."
          value={codigoBarras}
          onChange={(e) => setCodigoBarras(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
            }
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
        />
      </div>

      {/* Precios */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Precio de Venta ($) *</label>
          <input
            type="number"
            step="0.5"
            min="0"
            required
            placeholder="0.00"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            value={precioVenta}
            onChange={(e) => setPrecioVenta(e.target.value)}
          />
        </div>

        {activeTab !== "SERVICIO" && (
          <div className="flex flex-col gap-1">
            <label className="font-bold text-slate-700">Costo Referencia ($)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              placeholder="0.00"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
              value={costoReferencia}
              onChange={(e) => setCostoReferencia(e.target.value)}
            />
          </div>
        )}
      </div>
    </>
  );
}
