import BotonCamara from "../../camara/BotonCamara";
import { MapPin, Barcode, Printer, Sparkles } from "lucide-react";
import Select from "../../common/Select";

export default function CategoriaPreciosSection({ form }) {
  const {
    activeTab,
    idCategoria,
    handleCategoriaChange,
    categoriasFiltradas,
    codigoUbicacion,
    setCodigoUbicacion,
    codigoBarras,
    setCodigoBarras,
    editItemId,
    codigoGuardado,
    isGeneratingBarcode,
    barcodeError,
    setBarcodeError,
    handleGenerarCodigoInterno,
    handleAbrirImprimirEtiqueta,
    ubicacionesExistentes,
    activo,
    setActivo,
    precioVenta,
    setPrecioVenta,
    costoReferencia,
    setCostoReferencia,
  } = form;

  const precios = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 shrink-0">
      <div className="flex flex-col gap-1">
        <label className="font-bold text-slate-700">Precio de Venta ($) *</label>
        <input
          type="number"
          step="0.01"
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
          <label htmlFor="item-costo-referencia" className="font-bold text-slate-700">
            Costo (opcional)
          </label>
          <input
            id="item-costo-referencia"
            type="number"
            step="0.01"
            min="0"
            placeholder="Sin costo"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
            value={costoReferencia}
            onChange={(e) => setCostoReferencia(e.target.value)}
          />
          <p className="text-[12px] font-medium text-slate-500">
            Déjalo vacío si no lo sabes.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Al editar, el precio va primero: es lo que más se cambia */}
      {editItemId && precios}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 shrink-0">
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Categoría del Sistema *</label>
          <Select
            required
            placeholder="-- Selecciona Categoría --"
            value={idCategoria}
            onChange={(e) => handleCategoriaChange(e.target.value)}
            options={categoriasFiltradas.map((c) => ({
              value: c.IdCategoria ?? c.id_categoria,
              label:
                editItemId && activeTab !== "SERVICIO"
                  ? `${c.NombreCategoria ?? c.nombre} · ${c.Clasificacion ?? c.clasificacion}`
                  : (c.NombreCategoria ?? c.nombre),
            }))}
          />
        </div>

        {/* Coordenada de Ubicación (Solo Físicos) */}
        {activeTab !== "SERVICIO" ? (
          <div className="flex flex-col gap-1">
            <label className="inline-flex items-center gap-1 font-bold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>Coordenada (Rack / Gaveta)</span>
              <span className="text-[11px] text-slate-400 font-normal">(Opcional)</span>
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

      {/* Código de barras (solo productos físicos; Enter del lector USB no envía el formulario) */}
      {activeTab !== "SERVICIO" && (
        <div className="flex flex-col gap-1.5 shrink-0">
          <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
            <Barcode className="h-3.5 w-3.5 text-slate-600 shrink-0" />
            <span>Código de barras</span>
            <span className="text-[11px] text-slate-400 font-normal">(Opcional · compatible con lector USB)</span>
          </label>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="text"
              placeholder="Escanea con el lector o escribe el código de barras..."
              value={codigoBarras}
              onChange={(e) => {
                setCodigoBarras(e.target.value);
                if (barcodeError) setBarcodeError?.(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                }
              }}
              className="min-w-0 basis-full sm:flex-1 sm:basis-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />

            <BotonCamara
              titulo="Leer código con la cámara"
              onCodigo={(codigo) => {
                setCodigoBarras(codigo);
                if (barcodeError) setBarcodeError?.(null);
              }}
            />

            {editItemId && !codigoGuardado && !String(codigoBarras || "").trim() && (
              <button
                type="button"
                onClick={handleGenerarCodigoInterno}
                disabled={isGeneratingBarcode}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-extrabold text-white shadow-2xs hover:bg-blue-700 disabled:opacity-60 cursor-pointer shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{isGeneratingBarcode ? "Generando..." : "Generar"}</span>
              </button>
            )}

            {editItemId && codigoGuardado && (
              <button
                type="button"
                onClick={handleAbrirImprimirEtiqueta}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <Printer className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <span>Imprimir etiqueta</span>
              </button>
            )}
          </div>

          {!editItemId && (
            <p className="text-[12px] font-medium text-slate-500">
              Si lo dejas vacío, se asigna uno interno al guardar
            </p>
          )}

          {barcodeError && (
            <p className="text-[12px] font-bold text-rose-600">{barcodeError}</p>
          )}
        </div>
      )}

      {!editItemId && precios}
    </>
  );
}
