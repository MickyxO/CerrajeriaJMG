import { Car, Plus, Trash2, Loader2 } from "lucide-react";
import CreatableCombobox from "../CreatableCombobox";
import { ANIO_MINIMO_VEHICULO, obtenerAnioMaximoVehiculo } from "../../../utils/compatibilidad";

export default function CompatibilidadSection({
  compatibilidades,
  cargandoCompatibilidad,
  marcasVehiculo,
  cargarModelosDeMarca,
  obtenerModelosSugeridos,
  onAgregarFila,
  onActualizarFila,
  onQuitarFila,
}) {
  const anioMax = obtenerAnioMaximoVehiculo();

  const prevenirEnter = (e) => {
    if (e.key === "Enter") e.preventDefault();
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-800 font-extrabold text-xs">
          <Car className="h-4 w-4 text-blue-600 shrink-0" />
          <span>Compatibilidad vehicular</span>
          <span className="text-[10px] font-semibold text-slate-400">(Opcional)</span>
        </div>
        <button
          type="button"
          onClick={onAgregarFila}
          className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:bg-blue-700 active:scale-95 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Agregar vehículo</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-500">
        Registra marca, modelo y rango de años compatibles para filtrar refacciones por vehículo en el POS.
      </p>

      {cargandoCompatibilidad ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-5 text-xs text-slate-400 font-semibold">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Cargando compatibilidad...</span>
        </div>
      ) : compatibilidades.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/80 py-5 px-3 text-center text-slate-400">
          <Car className="h-6 w-6 text-slate-300" />
          <p className="mt-1.5 text-xs font-semibold text-slate-500">Sin compatibilidad específica registrada.</p>
          <p className="text-[11px] text-slate-400">
            Pulsa &ldquo;Agregar vehículo&rdquo; para indicar marca, modelo y años (ej. Honda Civic 2006-2011).
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {compatibilidades.map((fila, idx) => {
            const modelos = obtenerModelosSugeridos(fila.marca);
            return (
              <div
                key={fila._uid || idx}
                className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-2.5 sm:grid-cols-[1.2fr_1.2fr_0.75fr_0.75fr_auto] sm:items-end"
              >
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-600">Marca *</label>
                  <CreatableCombobox
                    value={fila.marca}
                    onChange={(val) => {
                      onActualizarFila(idx, "marca", val);
                      if (val) cargarModelosDeMarca(val);
                    }}
                    options={marcasVehiculo}
                    placeholder="Ej. Honda"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-600">Modelo</label>
                  <CreatableCombobox
                    value={fila.modelo}
                    onChange={(val) => onActualizarFila(idx, "modelo", val)}
                    options={modelos}
                    placeholder="Ej. Civic (opc.)"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-600">Año desde</label>
                  <input
                    type="number"
                    min={ANIO_MINIMO_VEHICULO}
                    max={anioMax}
                    placeholder="2006"
                    value={fila.anioDesde}
                    onChange={(e) => onActualizarFila(idx, "anioDesde", e.target.value)}
                    onKeyDown={prevenirEnter}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-600">Año hasta</label>
                  <input
                    type="number"
                    min={ANIO_MINIMO_VEHICULO}
                    max={anioMax}
                    placeholder="2011"
                    value={fila.anioHasta}
                    onChange={(e) => onActualizarFila(idx, "anioHasta", e.target.value)}
                    onKeyDown={prevenirEnter}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onQuitarFila(idx)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer self-end"
                  title="Quitar fila de compatibilidad"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
