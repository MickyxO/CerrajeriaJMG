import {
  CampoBotones,
  CampoChip,
  CampoForja,
  CampoFrecuencia,
  CampoMarca,
  CampoModelo,
  CampoSubtipo,
} from "./CamposAutomotrices";

/** Alta de un producto automotriz: estos datos arman el nombre. */
export default function SeccionAutomotriz({ form }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 flex flex-col gap-3 shrink-0">
      <span className="font-extrabold text-blue-900 flex items-center gap-1.5">
        <span>Atributos Automotrices:</span>
        <span className="hidden text-[11px] text-blue-600 font-semibold sm:inline">(Generación canónica sin errores ortográficos)</span>
      </span>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoSubtipo form={form} />
        <CampoMarca form={form} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <CampoModelo form={form} onChange={form.handleAutoModeloChange} />
        <CampoBotones form={form} />
        <CampoForja form={form} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-blue-100/80">
        <CampoChip form={form} />
        <CampoFrecuencia form={form} />
      </div>
    </div>
  );
}
