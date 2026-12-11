import { useState } from "react";
import { Package, Search, Plus, Trash2, ArrowUp, ArrowDown, MapPin, Loader2, X } from "lucide-react";
import { useBusquedaRefacciones } from "../../../hooks/useBusquedaRefacciones";
import { resumirCompatibilidades } from "../../../utils/compatibilidad";

export default function KitRefaccionesSection({
  kitComponentes,
  onAgregarComponente,
  onCambiarCantidad,
  onQuitarComponente,
  onMoverComponente,
  cargandoKit,
  idServicioActual,
  itemsList,
}) {
  const [busquedaTexto, setBusquedaTexto] = useState("");

  const { resultados, cargando, hayTexto } = useBusquedaRefacciones({
    activo: true,
    texto: busquedaTexto,
    idServicio: idServicioActual,
    articulosLocales: itemsList,
    limiteFrecuentes: 6,
  });

  const idsEnKit = new Set(kitComponentes.map((c) => Number(c.IdItem)));

  const handleSeleccionar = (item) => {
    onAgregarComponente(item);
    setBusquedaTexto("");
  };

  return (
    <div className="pt-2.5 border-t border-amber-200/70 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-800 font-extrabold text-xs">
          <Package className="h-4 w-4 text-amber-600 shrink-0" />
          <span>Kit de refacciones (Salida automática en POS)</span>
        </div>
        {kitComponentes.length > 0 && (
          <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-black text-amber-950">
            {kitComponentes.length} {kitComponentes.length === 1 ? "pieza" : "piezas"}
          </span>
        )}
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Al agregar este servicio al ticket en el POS, las refacciones del kit se añadirán automáticamente a $0 para descontar su stock al cobrar.
      </p>

      {/* Buscador tolerante para agregar refacciones */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={busquedaTexto}
          onChange={(e) => setBusquedaTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          placeholder="Buscar refacción por nombre, marca, forja o código de barras..."
          className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 py-2 text-xs font-bold text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
        />
        {busquedaTexto && (
          <button
            type="button"
            onClick={() => setBusquedaTexto("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            title="Limpiar búsqueda"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Resultados de búsqueda */}
      {hayTexto && (
        <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-xs">
          {cargando && resultados.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-400 font-semibold">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Buscando refacciones...</span>
            </div>
          ) : resultados.length === 0 ? (
            <div className="py-4 text-center text-xs text-slate-400 font-medium">
              No se encontraron refacciones con &ldquo;{busquedaTexto}&rdquo;.
            </div>
          ) : (
            resultados.map((part) => {
              const yaExiste = idsEnKit.has(Number(part.IdItem));
              const compResumen = resumirCompatibilidades(part.Compatibilidades, part.CompatibilidadMarca);
              return (
                <button
                  key={part.IdItem}
                  type="button"
                  onClick={() => handleSeleccionar(part)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-blue-50/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 truncate">{part.Nombre}</div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                      <span>Stock: {part.StockActual ?? 0}</span>
                      {part.CodigoUbicacion && (
                        <span className="inline-flex items-center gap-0.5 text-amber-800 font-bold">
                          <MapPin className="h-2.5 w-2.5" />
                          {part.CodigoUbicacion}
                        </span>
                      )}
                      {compResumen && <span className="truncate text-slate-400">· {compResumen}</span>}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2 py-1 text-[10px] font-black text-white shrink-0">
                    <Plus className="h-3 w-3" />
                    {yaExiste ? "+1" : "Agregar"}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Lista de componentes actuales del kit */}
      {cargandoKit ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-amber-200/80 bg-white py-4 text-xs text-slate-400 font-semibold">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Cargando componentes del kit...</span>
        </div>
      ) : kitComponentes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-200 bg-white/70 py-5 px-3 text-center text-slate-400">
          <Package className="h-6 w-6 text-slate-300" />
          <p className="mt-1.5 text-xs font-semibold text-slate-500">
            Este servicio no tiene refacciones en su kit todavía.
          </p>
          <p className="text-[11px] text-slate-400">
            Usa el buscador de arriba para agregar una o más piezas físicas.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {kitComponentes.map((comp, idx) => (
            <div
              key={comp.IdItem}
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/90 bg-white px-3 py-2 shadow-2xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black text-amber-700 bg-amber-100 rounded px-1.5 py-0.5 shrink-0">
                    #{idx + 1}
                  </span>
                  <strong className="truncate text-xs font-bold text-slate-800">{comp.Nombre}</strong>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-500 font-medium">
                  <span>Stock: {comp.StockActual ?? 0}</span>
                  {comp.CodigoUbicacion && (
                    <span className="inline-flex items-center gap-0.5 text-blue-600 font-bold">
                      <MapPin className="h-2.5 w-2.5" />
                      {comp.CodigoUbicacion}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <label className="sr-only" htmlFor={`kit-cant-${comp.IdItem}`}>
                  Cantidad
                </label>
                <input
                  id={`kit-cant-${comp.IdItem}`}
                  type="number"
                  min="1"
                  max="999"
                  value={comp.Cantidad}
                  onChange={(e) => onCambiarCantidad(comp.IdItem, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                  }}
                  className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-center text-xs font-black text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  title="Cantidad a descontar por servicio"
                />

                {kitComponentes.length > 1 && (
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoverComponente(idx, idx - 1)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      title="Subir"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === kitComponentes.length - 1}
                      onClick={() => onMoverComponente(idx, idx + 1)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      title="Bajar"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onQuitarComponente(comp.IdItem)}
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  title="Quitar del kit"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
