import { Car, X } from "lucide-react";
import CreatableCombobox from "../../../components/items/CreatableCombobox";
import { ANIO_MINIMO_VEHICULO, obtenerAnioMaximoVehiculo } from "../../../utils/compatibilidad";

export default function SelectorVehiculo({
  vehiculo,
  marcas = [],
  modelosSugeridos = [],
  onChangeMarca,
  onChangeModelo,
  onChangeAnio,
  onLimpiar,
  compacto = false,
}) {
  const anioMax = obtenerAnioMaximoVehiculo();
  const hayAlgunDato = Boolean(vehiculo?.marca || vehiculo?.modelo || vehiculo?.anio);

  return (
    <div
      className={`flex flex-col gap-2 rounded-2xl border transition-colors ${
        hayAlgunDato
          ? "border-blue-300 bg-blue-50/60"
          : "border-slate-200 bg-slate-50/70"
      } ${compacto ? "p-2.5" : "p-3"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700">
          <Car className={`h-3.5 w-3.5 shrink-0 ${hayAlgunDato ? "text-blue-600" : "text-slate-500"}`} />
          <span>Vehículo de la venta</span>
          {hayAlgunDato && (
            <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-black text-blue-800">
              Activo
            </span>
          )}
        </div>
        {hayAlgunDato && (
          <button
            type="button"
            onClick={onLimpiar}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold text-slate-500 hover:bg-white hover:text-rose-600 cursor-pointer"
          >
            <X className="h-3 w-3" />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1.2fr_1.2fr_0.8fr]">
        <CreatableCombobox
          value={vehiculo?.marca || ""}
          onChange={onChangeMarca}
          options={marcas}
          placeholder="Marca (ej. Honda)"
        />
        <CreatableCombobox
          value={vehiculo?.modelo || ""}
          onChange={onChangeModelo}
          options={modelosSugeridos}
          placeholder="Modelo (ej. Civic)"
        />
        <input
          type="number"
          min={ANIO_MINIMO_VEHICULO}
          max={anioMax}
          value={vehiculo?.anio || ""}
          onChange={(e) => onChangeAnio(e.target.value)}
          placeholder="Año (ej. 2008)"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
        />
      </div>
    </div>
  );
}
