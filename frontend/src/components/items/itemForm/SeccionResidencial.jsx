import CamposResidenciales from "./CamposResidenciales";

/** Alta de un producto residencial: estos datos arman el nombre. */
export default function SeccionResidencial({ form }) {
  return (
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5 flex flex-col gap-3 shrink-0">
      <span className="font-extrabold text-emerald-950 flex items-center justify-between">
        <span>Catálogo de Forjas y Cerrajería Tradicional:</span>
        <span className="text-[11px] text-emerald-700 font-semibold">Atajos rápidos Alba, Yale, Tover</span>
      </span>

      <CamposResidenciales form={form} alElegirAtajo={() => form.setIsManualNameEdit(false)} />
    </div>
  );
}
