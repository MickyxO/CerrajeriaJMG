import { resolveImagenUrl } from "../utils/formato";
import { IMAGE_VARIANTS } from "../../../utils/image";
import { RESIDENCIAL_FAST_KEYS } from "../utils/constantes";
import { renderCategoriaIcon } from "../utils/categoriaIcon";
import SubmenuModelosFrecuentes from "./SubmenuModelosFrecuentes";

export default function ResidencialCuadros({
  categoriasPorMacro,
  articulosEnMacroActiva,
  activeFastKeySubmenu,
  handleFastKeyClick,
  setActiveFastKeySubmenu,
  setSubCategoriaId,
  activeKeyConfig,
  modelsForActiveSubmenu,
  addedFeedback,
  handleSelectSubmenuModel,
  catalogo,
  addItem,
  setAddedFeedback,
}) {
  const chapaCat = (categoriasPorMacro.RESIDENCIAL || []).find((c) => c.NombreCategoria === "Chapas");
  const candadoCat = (categoriasPorMacro.RESIDENCIAL || []).find((c) => c.NombreCategoria === "Candados");
  const chapaImg = resolveImagenUrl(chapaCat?.ImagenUrl, IMAGE_VARIANTS.THUMB);
  const candadoImg = resolveImagenUrl(candadoCat?.ImagenUrl, IMAGE_VARIANTS.THUMB);
  const chapaCount = chapaCat ? articulosEnMacroActiva.filter((it) => String(it.IdCategoria) === String(chapaCat.IdCategoria)).length : 0;
  const candadoCount = candadoCat ? articulosEnMacroActiva.filter((it) => String(it.IdCategoria) === String(candadoCat.IdCategoria)).length : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {/* 6 Duplicados Residenciales Estándar */}
        {RESIDENCIAL_FAST_KEYS.map((keyBtn) => {
          const isSubmenuOpen = activeFastKeySubmenu === keyBtn.id;
          return (
            <div
              key={keyBtn.id}
              role="button"
              tabIndex={0}
              onClick={() => handleFastKeyClick(keyBtn)}
              className={`group flex min-h-[140px] flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition-all active:scale-95 cursor-pointer ${
                isSubmenuOpen
                  ? "border-amber-500 bg-amber-50/80 shadow-md ring-2 ring-amber-400"
                  : "border-slate-200 bg-white shadow-xs hover:-translate-y-1 hover:border-amber-400 hover:shadow-md"
              }`}
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl transition-transform group-hover:scale-110 ${
                  isSubmenuOpen ? "bg-amber-100" : "bg-amber-50"
                }`}
              >
                {keyBtn.icon}
              </div>
              <strong
                className={`mt-1.5 text-xs font-bold leading-tight ${
                  isSubmenuOpen ? "text-amber-800" : "text-slate-800 group-hover:text-amber-700"
                }`}
              >
                {keyBtn.nombre}
              </strong>
              <div className="mt-1 flex items-center gap-1">
                <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-900">
                  {keyBtn.badge}
                </span>
                {keyBtn.hasSubmenu ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      isSubmenuOpen ? "bg-amber-600 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {isSubmenuOpen ? "▲ Cerrar" : "▼ Modelos"}
                  </span>
                ) : (
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    Directo
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Chapas */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveFastKeySubmenu(null);
            setSubCategoriaId(chapaCat?.IdCategoria || 53);
          }}
          className="group flex min-h-[140px] flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-xs transition-all hover:-translate-y-1 hover:border-amber-400 hover:shadow-md active:scale-95 cursor-pointer"
        >
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-amber-50 text-2xl transition-transform group-hover:scale-110">
            {chapaImg ? (
              <img src={chapaImg} alt="Chapas" className="h-full w-full object-contain" />
            ) : (
              renderCategoriaIcon("Chapas", "text-amber-700")
            )}
          </div>
          <strong className="mt-1.5 text-xs font-bold text-slate-800 leading-tight group-hover:text-amber-700">
            Chapas
          </strong>
          <span className="mt-1 rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
            {chapaCount > 0 ? `${chapaCount} productos` : "Ver catálogo"}
          </span>
        </div>

        {/* Candados */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveFastKeySubmenu(null);
            setSubCategoriaId(candadoCat?.IdCategoria || 54);
          }}
          className="group flex min-h-[140px] flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-sm transition-all hover:-translate-y-1 hover:border-amber-400 hover:shadow-md active:scale-95 cursor-pointer"
        >
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-amber-50 text-2xl transition-transform group-hover:scale-110">
            {candadoImg ? (
              <img src={candadoImg} alt="Candados" className="h-full w-full object-contain" />
            ) : (
              renderCategoriaIcon("Candados", "text-amber-700")
            )}
          </div>
          <strong className="mt-1.5 text-xs font-bold text-slate-800 leading-tight group-hover:text-amber-700">
            Candados
          </strong>
          <span className="mt-1 rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
            {candadoCount > 0 ? `${candadoCount} productos` : "Ver catálogo"}
          </span>
        </div>
      </div>

    {/* SUB-MENÚ DESPLEGABLE DE MODELOS FRECUENTES */}
    {activeFastKeySubmenu && activeKeyConfig && (
<SubmenuModelosFrecuentes
  activeKeyConfig={activeKeyConfig}
  modelsForActiveSubmenu={modelsForActiveSubmenu}
  setActiveFastKeySubmenu={setActiveFastKeySubmenu}
  addedFeedback={addedFeedback}
  handleSelectSubmenuModel={handleSelectSubmenuModel}
  catalogo={catalogo}
  addItem={addItem}
  setAddedFeedback={setAddedFeedback}
/>
    )}
    </div>
  );
}
