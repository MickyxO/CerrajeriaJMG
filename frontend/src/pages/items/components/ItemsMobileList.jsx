import { Copy, History, Wrench } from "lucide-react";
import { resolveImageUrl } from "../../../utils/image";
import ImagenMiniatura from "../../../components/common/ImagenMiniatura";
import { API_URL } from "../../../services/api";
import { formatMoney } from "../../../utils/formato";

export default function ItemsMobileList({ itemsFiltrados, isLoading, catMap, setZoomSrc, openCountModal, openMovimientosItem, openVincularRefaccionModal, openEditItemModal, openDuplicarItemModal, handleReactivarItem, handleDeleteItem }) {
  return (
    <div className="lg:hidden divide-y divide-slate-100">
    {itemsFiltrados.length === 0 && !isLoading && (
      <div className="py-12 text-center text-xs font-semibold text-slate-400 px-4">
        No se encontraron productos o servicios con los filtros aplicados.
      </div>
    )}

    {itemsFiltrados.map((item) => {
      const esServicio = Boolean(item.EsServicio);
      const stock = Number(item.StockActual ?? 0);
      const min = Number(item.StockMinimo ?? 0);
      const isOut = !esServicio && stock <= 0;
      const isLow = !esServicio && stock > 0 && stock <= min;
      const catName = catMap.get(String(item.IdCategoria)) || item.NombreCategoria || "-";
      const usaCategoria = !item.ImagenUrl && Boolean(item.ImagenCategoria);
      const rawImagen = item.ImagenUrl || item.ImagenCategoria || null;
      const imgUrl = rawImagen ? resolveImageUrl(rawImagen, { apiBaseUrl: API_URL }) : null;

      const placeholderIcono = (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100">
          {esServicio ? (
            <svg className="h-6 w-6 text-purple-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          ) : (
            <svg className="h-6 w-6 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21 2-2 2m-1.5 1.5L10 13l-4 4-2-2 4-4 7.5-7.5" /><circle cx="7.5" cy="16.5" r="3.5" />
            </svg>
          )}
        </div>
      );

      return (
        <div key={item.IdItem} className={`px-4 py-3.5 ${!item.Activo ? "opacity-60" : ""}`}>
          {/* Fila superior: foto + nombre + precio */}
          <div className="flex items-start gap-3">
            {/* Thumbnail */}
            <div className="shrink-0">
              {imgUrl ? (
                <ImagenMiniatura
                  url={rawImagen}
                  alt={item.Nombre}
                  loading="lazy"
                  onClick={() => setZoomSrc(imgUrl)}
                  title={usaCategoria ? "Imagen de la categoría (sin foto propia)" : undefined}
                  className={`h-14 w-14 rounded-2xl border object-cover cursor-zoom-in ${usaCategoria ? "border-dashed border-slate-300 opacity-50 grayscale-[40%]" : "border-slate-200"}`}
                  placeholder={placeholderIcono}
                />
              ) : (
                placeholderIcono
              )}
            </div>

            {/* Nombre + badges + meta */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                <strong className="text-sm font-extrabold text-slate-900 leading-tight">{item.Nombre}</strong>
                {esServicio && (
                  <span className="rounded-md bg-purple-100 px-1.5 py-0.5 text-[10px] font-black text-purple-800">Servicio</span>
                )}
                {!item.Activo && (
                  <span className="rounded-md bg-rose-100 border border-rose-200 px-1.5 py-0.5 text-[10px] font-black text-rose-700">Inactivo</span>
                )}
                {esServicio && item.IdItemRefaccion && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-black text-indigo-700" title={`Refacción para POS (x${item.CantidadRefaccion || 1})`}>
                    <Wrench className="h-2.5 w-2.5" />
                    <span>↳ {item.NombreRefaccionVinculada || `Refacción #${item.IdItemRefaccion}`} (x{item.CantidadRefaccion || 1})</span>
                  </span>
                )}
              </div>

              {/* Categoría + Ubicación */}
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{catName}</span>
                {item.CodigoUbicacion && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-black text-amber-800">
                    <svg className="h-2.5 w-2.5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
                    </svg>
                    {item.CodigoUbicacion}
                  </span>
                )}
              </div>

              {/* Meta automotriz */}
              {(item.CompatibilidadMarca || item.TipoChip || item.Frecuencia) && (
                <div className="mt-0.5 flex flex-wrap gap-1.5 text-[10px] text-slate-400 font-medium">
                  {item.CompatibilidadMarca && <span>Marca: {item.CompatibilidadMarca}</span>}
                  {item.TipoChip && <span>Chip: {item.TipoChip}</span>}
                  {item.Frecuencia && <span>Freq: {item.Frecuencia}</span>}
                </div>
              )}
            </div>

            {/* Precio + Stock — columna derecha */}
            <div className="shrink-0 text-right">
              <div className="text-base font-black text-slate-900">{formatMoney(item.PrecioVenta)}</div>
              {Number(item.CostoReferencia) > 0 && (
                <div className="text-[10px] text-slate-400">Costo: {formatMoney(item.CostoReferencia)}</div>
              )}
              {/* Stock badge */}
              {!esServicio && item.AlertaStock && (
                <span className={`mt-1 inline-flex items-center justify-center rounded-lg px-2 py-0.5 text-[11px] font-black ${
                  isOut
                    ? "bg-rose-100 text-rose-900 border border-rose-200"
                    : isLow
                    ? "bg-amber-100 text-amber-900 border border-amber-200"
                    : "bg-emerald-100 text-emerald-900 border border-emerald-200"
                }`}>
                  {isOut ? (stock < 0 ? `${stock} piezas` : "Agotado") : isLow ? `${stock} ⚠` : `${stock} pzs`}
                </span>
              )}
              {!esServicio && !item.AlertaStock && (
                <span className="mt-1 inline-flex rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400 border border-slate-200">
                  Sin ctrl.
                </span>
              )}
            </div>
          </div>

          {/* Fila inferior: botones de acción */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            {/* Contar Stock (Físicos) */}
            {!esServicio && item.Activo && item.AlertaStock && (
              <button
                type="button"
                onClick={() => openCountModal(item)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-black text-blue-700 active:scale-95 cursor-pointer"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="18" x="3" y="3" rx="2" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="12" y1="8" x2="12" y2="16" />
                </svg>
                <span>Contar</span>
              </button>
            )}

            {/* Vincular Refacción (Servicios Activos) */}
            {esServicio && item.Activo && (
              <button
                type="button"
                onClick={() => openVincularRefaccionModal(item)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black active:scale-95 cursor-pointer ${
                  item.IdItemRefaccion
                    ? "border-purple-300 bg-purple-100 text-purple-900 hover:bg-purple-200"
                    : "border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100"
                }`}
              >
                <Wrench className="h-3.5 w-3.5 text-purple-600" />
                <span>{item.IdItemRefaccion ? `Refacción (x${item.CantidadRefaccion || 1})` : "+ Refacción"}</span>
              </button>
            )}

            {/* Movimientos (solo productos físicos) */}
            {!esServicio && (
              <button
                type="button"
                onClick={() => openMovimientosItem(item)}
                title={`Ver movimientos de ${item.Nombre}`}
                aria-label={`Movimientos de ${item.Nombre}`}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 cursor-pointer"
              >
                <History className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                <span>Movimientos</span>
              </button>
            )}

            {/* Editar */}
            <button
              type="button"
              onClick={() => openEditItemModal(item)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 cursor-pointer"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              </svg>
              <span>Editar</span>
            </button>

            {/* Duplicar (solo activos) */}
            {item.Activo && (
              <button
                type="button"
                onClick={() => openDuplicarItemModal(item)}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 shrink-0" />
                <span>Duplicar</span>
              </button>
            )}

            {/* Eliminar / Reactivar */}
            {!item.Activo ? (
              <button
                type="button"
                onClick={() => handleReactivarItem(item)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700 active:scale-95 cursor-pointer"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" />
                </svg>
                <span>Reactivar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleDeleteItem(item)}
                className="flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-bold text-rose-700 active:scale-95 cursor-pointer"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            )}
          </div>
        </div>
      );
    })}
  </div>
  );
}
