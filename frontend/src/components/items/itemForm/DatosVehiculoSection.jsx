import { Car } from "lucide-react";
import { CampoChip, CampoFrecuencia, CampoMarca } from "./CamposAutomotrices";

/** Datos del vehículo que se guardan en el producto. Solo al editar: cambiarlos no toca el nombre. */
export default function DatosVehiculoSection({ form }) {
  return (
    <div className="flex shrink-0 flex-col gap-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5">
      <span className="inline-flex items-center gap-2 font-extrabold text-blue-900">
        <Car className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
        <span>Datos del vehículo</span>
      </span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <CampoMarca form={form} etiqueta="Marca Vehicular" />
        <CampoChip form={form} />
        <CampoFrecuencia form={form} />
      </div>
    </div>
  );
}
