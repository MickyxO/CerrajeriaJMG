import { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import CamposResidenciales from "./CamposResidenciales";
import { CampoBotones, CampoForja, CampoModelo, CampoSubtipo } from "./CamposAutomotrices";

/**
 * Solo al editar: vuelve a armar el nombre con el tipo, la forja, etc.
 * Empieza cerrado y el nombre no cambia hasta pulsar «Usar este nombre».
 */
export default function RearmarNombreSection({ form }) {
  const [abierto, setAbierto] = useState(false);
  const { activeTab, autoSubtipo, canonicalGeneratedName, setAutoModelo, setManualName, bodyRef } = form;
  const esAutomotriz = activeTab === "AUTOMOTRIZ";
  const nombreListo = esAutomotriz && !String(autoSubtipo || "").trim() ? "" : canonicalGeneratedName;

  const usarNombre = () => {
    setManualName(nombreListo);
    setAbierto(false);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  // Enter en estos campos no debe guardar el producto con el nombre anterior
  const evitarGuardar = (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") e.preventDefault();
  };

  return (
    <div className="shrink-0 rounded-2xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        className="flex min-h-[44px] w-full items-center gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs font-extrabold text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer"
      >
        {abierto ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
        )}
        <span>Volver a armar el nombre</span>
      </button>

      {abierto && (
        <div className="flex flex-col gap-3 border-t border-slate-200 p-3.5" onKeyDown={evitarGuardar}>
          {esAutomotriz ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CampoSubtipo form={form} />
              <CampoModelo form={form} onChange={setAutoModelo} />
              <CampoBotones form={form} />
              <CampoForja form={form} />
            </div>
          ) : (
            <CamposResidenciales form={form} />
          )}

          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="block text-[12px] font-semibold text-slate-500">Quedaría así:</span>
              <strong className="block break-words text-sm font-black text-slate-900">
                {nombreListo || (esAutomotriz ? "Elige el subtipo" : "Elige una forja")}
              </strong>
            </div>
            <button
              type="button"
              disabled={!nombreListo}
              onClick={usarNombre}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-blue-600 bg-white px-4 py-2 text-xs font-extrabold text-blue-700 hover:bg-blue-50 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 cursor-pointer"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Usar este nombre</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
