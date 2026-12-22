import Select from "../../common/Select";
import { FORJAS_RESIDENCIALES_RAPIDAS } from "../catalogConstants";

export default function SeccionResidencial({ form }) {
  const {
    resTipo,
    setResTipo,
    resForja,
    setResForja,
    setIsManualNameEdit,
  } = form;

  return (
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5 flex flex-col gap-3 shrink-0">
      <span className="font-extrabold text-emerald-950 flex items-center justify-between">
        <span>Catálogo de Forjas y Cerrajería Tradicional:</span>
        <span className="text-[10px] text-emerald-700 font-semibold">Atajos rápidos Alba, Yale, Tover</span>
      </span>

      {/* Atajos Rápidos de un clic */}
      <div className="flex flex-wrap gap-1.5">
        {FORJAS_RESIDENCIALES_RAPIDAS.map((item) => (
          <button
            key={item.ref}
            type="button"
            onClick={() => {
              setResTipo(item.tipo);
              setResForja(item.ref);
              setIsManualNameEdit(false);
            }}
            className={`rounded-xl px-2.5 py-1 text-[11px] font-black border transition-all cursor-pointer ${
              resForja === item.ref
                ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-100/60"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-emerald-100">
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Tipo de Llave / Artículo</label>
          <Select
            value={resTipo}
            onChange={(e) => setResTipo(e.target.value)}
            options={[
              { value: "CASA", label: "CASA (Llave residencial tradicional)" },
              { value: "MOTO", label: "MOTO (Llave de motocicleta)" },
              { value: "CANDADO", label: "CANDADO (Llave de candado)" },
              { value: "TETRA", label: "TETRA (Llave de cruz / tetra)" },
              { value: "PUNTOS", label: "PUNTOS (Llave de seguridad multipuntos)" },
              { value: "CHAPA", label: "CHAPA / CERRADURA" },
            ]}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Referencia / Forja *</label>
          <input
            type="text"
            value={resForja}
            onChange={(e) => setResForja(e.target.value.toUpperCase())}
            placeholder="Ej. E4B, YA22D, TR5, S6..."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none uppercase"
          />
        </div>
      </div>
    </div>
  );
}
