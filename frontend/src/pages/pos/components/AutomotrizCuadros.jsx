import { resolveImagenUrl } from "../utils/formato";
import { IMAGE_VARIANTS } from "../../../utils/image";
import { renderCategoriaIcon } from "../utils/categoriaIcon";

export default function AutomotrizCuadros({ categoriasPorMacro, articulosEnMacroActiva, handleSelectSubcategoria }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {(categoriasPorMacro.AUTOMOTRIZ || []).map((cat) => {
        const catImg = resolveImagenUrl(cat?.ImagenUrl, IMAGE_VARIANTS.THUMB);
        const totalArticulos = articulosEnMacroActiva.filter(
          (it) => String(it.IdCategoria) === String(cat.IdCategoria)
        ).length;

        return (
          <div
            key={cat.IdCategoria}
            role="button"
            tabIndex={0}
            onClick={() => handleSelectSubcategoria(cat.IdCategoria)}
            className="group flex min-h-[140px] flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-xs transition-all hover:-translate-y-1 hover:border-blue-500 hover:shadow-md active:scale-95 cursor-pointer"
          >
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-blue-50 text-2xl transition-transform group-hover:scale-110">
              {catImg ? (
                <img src={catImg} alt="" className="h-full w-full object-contain" />
              ) : (
                renderCategoriaIcon(cat.NombreCategoria, "text-blue-600")
              )}
            </div>
            <strong className="mt-1.5 text-xs font-bold text-slate-800 leading-tight group-hover:text-blue-600">
              {cat.NombreCategoria}
            </strong>
            <span className="mt-1 rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
              {totalArticulos} productos
            </span>
          </div>
        );
      })}

      {/* Cuadro para Ver Todos los productos automotrices */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleSelectSubcategoria("TODOS")}
        className="group flex min-h-[140px] flex-col items-center justify-between rounded-2xl border border-dashed border-blue-300 bg-blue-50/50 p-3.5 text-center shadow-xs transition-all hover:-translate-y-1 hover:border-blue-500 hover:bg-blue-50 hover:shadow-md active:scale-95 cursor-pointer"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-2xl transition-transform group-hover:scale-110">
          <svg className="h-6 w-6 text-blue-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        </div>
        <strong className="mt-1.5 text-xs font-bold text-blue-900 leading-tight">
          Ver Todos
        </strong>
        <span className="mt-1 rounded-lg bg-blue-200/80 px-2.5 py-0.5 text-[11px] font-black text-blue-900">
          {articulosEnMacroActiva.length} productos
        </span>
      </div>
    </div>
  );
}
