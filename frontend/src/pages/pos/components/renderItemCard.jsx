import { Package, Car } from "lucide-react";
import { ZoomIn } from "lucide-react";
import { formatMoney } from "../../../utils/formato";
import { resolveImagenUrl, iconTextFromName } from "../utils/formato";
import { IMAGE_VARIANTS } from "../../../utils/image";
import { isServiceFlag } from "../utils/servicios";
import { resumirCompatibilidades } from "../../../utils/compatibilidad";
import ImagenMiniatura from "../../../components/common/ImagenMiniatura";

export function renderItemCard(item, addItem, onPreviewImage) {
  // Sin foto propia se usa la imagen de la categoría (atenuada y con una marca para distinguirla).
  const usaCategoria = !item?.ImagenUrl && Boolean(item?.ImagenCategoria);
  const rawImagen = item?.ImagenUrl || item?.ImagenCategoria || null;
  const src = resolveImagenUrl(rawImagen, IMAGE_VARIANTS.THUMB);
  const isService = isServiceFlag(item?.EsServicio);
  const compatResumen = resumirCompatibilidades(item?.Compatibilidades, item?.CompatibilidadMarca);
  const cantidadKit = Array.isArray(item?.Componentes) ? item.Componentes.length : 0;
  const lowStock =
    !isService &&
    Boolean(item?.AlertaStock) &&
    Number(item?.StockActual || 0) <= Number(item?.StockMinimo || 0);

  const abrirVistaPrevia = (e) => {
    e.stopPropagation();
    if (!src || !onPreviewImage) return;
    onPreviewImage({
      src: resolveImagenUrl(rawImagen, IMAGE_VARIANTS.LARGE) || src,
      name: item.Nombre,
      price: item.PrecioVenta,
      stock: item.StockActual,
      brand: item.CompatibilidadMarca,
      code: item.CodigoUbicacion,
      category: item.NombreCategoria,
      item,
    });
  };

  return (
    <div
      key={item.IdItem}
      role="button"
      tabIndex={0}
      onClick={() => addItem(item, 1)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          addItem(item, 1);
        }
      }}
      className="group relative flex min-h-[220px] flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-2 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md active:scale-95 cursor-pointer select-none"
    >
      {/* Imagen / Miniatura - Alta y con object-contain para ver toda la llave/carcasa */}
      <div className="relative flex h-32 sm:h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50/80 p-1.5">
        {/* Badge de Compatible con vehículo activo */}
        {item._compatibleVehiculo ? (
          <div className="absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-0.5 rounded-md border border-emerald-200 bg-emerald-50/95 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-700 shadow-2xs">
            <Car className="h-2.5 w-2.5 shrink-0" />
            <span>Compatible</span>
          </div>
        ) : null}

        {/* Badge de Coordenada Física [DD8] si existe */}
        {item.CodigoUbicacion ? (
          <div className="absolute top-1.5 right-1.5 z-10 inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/95 px-1.5 py-0.5 text-[11px] font-extrabold text-indigo-700 shadow-2xs backdrop-blur-xs">
            <svg className="h-2.5 w-2.5 shrink-0 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{item.CodigoUbicacion}</span>
          </div>
        ) : null}

        {src ? (
          <>
            <ImagenMiniatura
              url={rawImagen}
              alt={item.Nombre || ""}
              loading="lazy"
              className={`h-full w-full object-contain transition-transform group-hover:scale-105 ${usaCategoria ? "opacity-50 grayscale-[40%]" : ""}`}
              placeholder={
                <span className="text-xl font-extrabold text-slate-300">{iconTextFromName(item.Nombre)}</span>
              }
            />
            {usaCategoria ? (
              <span
                className="absolute bottom-1.5 left-1.5 z-10 rounded-md bg-slate-700/70 px-1.5 py-0.5 text-[11px] font-bold text-white"
                title="Imagen de la categoría (el artículo no tiene foto propia)"
              >
                Categoría
              </span>
            ) : null}
            {/* Botón flotante de lupa siempre visible con zona táctil >= 44 px */}
            <button
              type="button"
              aria-label={`Ver foto de ${item.Nombre || "producto"}`}
              className="absolute bottom-0.5 right-0.5 z-10 flex h-11 w-11 items-center justify-center rounded-xl text-white cursor-zoom-in"
              onClick={abrirVistaPrevia}
              title={`Ver foto de ${item.Nombre || "producto"}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/65 shadow-xs backdrop-blur-xs transition-colors hover:bg-slate-900/85">
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </>
        ) : (
          <span className="text-xl font-extrabold text-slate-300">
            {iconTextFromName(item.Nombre)}
          </span>
        )}
      </div>

      {/* Detalles del Producto */}
      <div className="mt-1.5 flex flex-1 flex-col gap-0.5">
        <strong className="line-clamp-2 text-xs font-bold text-slate-800 leading-snug group-hover:text-blue-600" title={item.Nombre}>
          {item.Nombre}
        </strong>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
          {item.CodigoUbicacion && !isService ? (
            <span className="inline-flex items-center gap-1 font-black bg-amber-100/70 text-amber-800 px-1.5 py-0.5 rounded-md border border-amber-200 shrink-0">
              <svg className="h-2.5 w-2.5 text-amber-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{item.CodigoUbicacion}</span>
            </span>
          ) : null}
          <span className="truncate" title={compatResumen || item.NombreCategoria}>
            {compatResumen ? `${compatResumen} · ` : ""}
            {item.NombreCategoria}
          </span>
        </div>
      </div>

      {/* Precio y Stock */}
      <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5">
        <strong className="text-xs sm:text-sm font-extrabold text-slate-900">
          {formatMoney(item.PrecioVenta)}
        </strong>

        {isService ? (
          <div className="flex items-center gap-1">
            <span className="rounded-md bg-purple-50 px-1.5 py-0.5 text-[11px] font-bold text-purple-700">
              Servicio
            </span>
            {cantidadKit > 1 ? (
              <span
                className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[11px] font-black text-amber-800"
                title={`Kit de ${cantidadKit} refacciones incluidas`}
              >
                <Package className="h-2.5 w-2.5" />
                Kit ({cantidadKit})
              </span>
            ) : (cantidadKit === 1 || item.IdItemRefaccion) && (
              <span
                className="inline-flex items-center gap-0.5 rounded-md bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[11px] font-black text-indigo-700"
                title={`Refacción incluida: ${item.Componentes?.[0]?.Nombre || item.NombreRefaccionVinculada || 'Pieza'} (x${item.Componentes?.[0]?.Cantidad || item.CantidadRefaccion || 1})`}
              >
                <Package className="h-2.5 w-2.5" />
                +Refacción
              </span>
            )}
          </div>
        ) : lowStock ? (
          <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold text-rose-600">
            Agotándose ({item.StockActual})
          </span>
        ) : item.AlertaStock ? (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
            Stock: {item.StockActual}
          </span>
        ) : null}
      </div>
    </div>
  );
}
