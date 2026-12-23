import { Copy, History, Wrench } from "lucide-react";
import { resolveImageUrl } from "../../../utils/image";
import ImagenMiniatura from "../../../components/common/ImagenMiniatura";
import { API_URL } from "../../../services/api";
import { formatMoney } from "../../../utils/formato";
import { InsigniaExistencias } from "./ItemsTable";

export default function ItemsMobileList({
  itemsFiltrados,
  isLoading,
  catMap,
  setZoomSrc,
  openCountModal,
  openMovimientosItem,
  openVincularRefaccionModal,
  openEditItemModal,
  openDuplicarItemModal,
  handleReactivarItem,
  handleDeleteItem,
}) {
  return (
    <div className="xl:hidden">
      {itemsFiltrados.length === 0 && !isLoading ? (
        <div className="py-12 text-center text-xs font-semibold text-slate-400 px-4">
          No se encontraron productos o servicios con los filtros aplicados.
        </div>
      ) : (
        <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-2 md:gap-3 md:divide-y-0 md:p-4">
          {itemsFiltrados.map((item) => {
            const esServicio = Boolean(item.EsServicio);
            const catName = catMap.get(String(item.IdCategoria)) || item.NombreCategoria || "-";
            const usaCategoria = !item.ImagenUrl && Boolean(item.ImagenCategoria);
            const rawImagen = item.ImagenUrl || item.ImagenCategoria || null;
            const imgUrl = rawImagen ? resolveImageUrl(rawImagen, { apiBaseUrl: API_URL }) : null;

            const placeholderIcono = (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100">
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
              <div
                key={item.IdItem}
                className={`flex min-w-0 flex-col justify-between px-4 py-3.5 md:rounded-2xl md:border md:border-slate-200/80 md:bg-white md:p-3.5 md:shadow-2xs ${
                  !item.Activo ? "opacity-60" : ""
                }`}
              >
                {/* Fila superior: foto + nombre + precio */}
                <div className="flex min-w-0 items-start gap-2.5">
                  {/* Miniatura */}
                  <div className="shrink-0">
                    {imgUrl ? (
                      <ImagenMiniatura
                        url={rawImagen}
                        alt={item.Nombre}
                        loading="lazy"
                        onClick={() => setZoomSrc(imgUrl)}
                        title={usaCategoria ? "Imagen de la categoría (sin foto propia)" : undefined}
                        className={`h-12 w-12 rounded-2xl border object-cover cursor-zoom-in ${usaCategoria ? "border-dashed border-slate-300 opacity-50 grayscale-[40%]" : "border-slate-200"}`}
                        placeholder={placeholderIcono}
                      />
                    ) : (
                      placeholderIcono
                    )}
                  </div>

                  {/* Nombre + badges + meta */}
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                      <strong
                        title={item.Nombre}
                        className="line-clamp-2 text-sm font-extrabold leading-tight text-slate-900 [overflow-wrap:anywhere]"
                      >
                        {item.Nombre}
                      </strong>
                      {esServicio && (
                        <span className="shrink-0 rounded-md bg-purple-100 px-1.5 py-0.5 text-[12px] font-black text-purple-800">
                          Servicio
                        </span>
                      )}
                      {!item.Activo && (
                        <span className="shrink-0 rounded-md border border-rose-200 bg-rose-100 px-1.5 py-0.5 text-[12px] font-black text-rose-700">
                          Inactivo
                        </span>
                      )}
                    </div>

                    {esServicio && item.IdItemRefaccion && (
                      <div className="mt-1">
                        <span
                          className="inline-flex max-w-full items-start gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[12px] font-bold leading-snug text-indigo-700 [overflow-wrap:anywhere]"
                          title={`Refacción para POS (x${item.CantidadRefaccion || 1})`}
                        >
                          <Wrench className="mt-0.5 h-3 w-3 shrink-0" />
                          <span>
                            Descuenta: {item.NombreRefaccionVinculada || `Refacción #${item.IdItemRefaccion}`} (x{item.CantidadRefaccion || 1})
                          </span>
                        </span>
                      </div>
                    )}

                    {/* Categoría + Ubicación */}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        title={catName}
                        className="inline-block max-w-full rounded-full bg-slate-100 px-2 py-0.5 text-[12px] font-bold text-slate-600 [overflow-wrap:anywhere]"
                      >
                        {catName}
                      </span>
                      {item.CodigoUbicacion && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[12px] font-black text-amber-800">
                          <svg className="h-3 w-3 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
                          </svg>
                          {item.CodigoUbicacion}
                        </span>
                      )}
                    </div>

                    {/* Meta automotriz */}
                    {(item.CompatibilidadMarca || item.TipoChip || item.Frecuencia) && (
                      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[12px] font-medium text-slate-500">
                        {item.CompatibilidadMarca && (
                          <span className="[overflow-wrap:anywhere]">Marca: {item.CompatibilidadMarca}</span>
                        )}
                        {item.TipoChip && <span>Chip: {item.TipoChip}</span>}
                        {item.Frecuencia && <span>Freq: {item.Frecuencia}</span>}
                      </div>
                    )}
                  </div>

                  {/* Precio + Existencias — columna derecha */}
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-black text-slate-900 whitespace-nowrap">
                      {formatMoney(item.PrecioVenta)}
                    </div>
                    {Number(item.CostoReferencia) > 0 && (
                      <div className="text-[12px] font-semibold text-slate-400 whitespace-nowrap">
                        Costo: {formatMoney(item.CostoReferencia)}
                      </div>
                    )}
                    {!esServicio && (
                      <div className="mt-1">
                        <InsigniaExistencias item={item} />
                      </div>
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
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-black text-blue-700 active:scale-95 cursor-pointer"
                    >
                      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                      className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-black active:scale-95 cursor-pointer ${
                        item.IdItemRefaccion
                          ? "border-purple-300 bg-purple-100 text-purple-900 hover:bg-purple-200"
                          : "border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100"
                      }`}
                    >
                      <Wrench className="h-3.5 w-3.5 shrink-0 text-purple-600" />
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
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>Movimientos</span>
                    </button>
                  )}

                  {/* Editar */}
                  <button
                    type="button"
                    onClick={() => openEditItemModal(item)}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    </svg>
                    <span>Editar</span>
                  </button>

                  {/* Duplicar (solo activos) */}
                  {item.Activo && (
                    <button
                      type="button"
                      onClick={() => openDuplicarItemModal(item)}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 cursor-pointer"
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
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700 active:scale-95 cursor-pointer"
                    >
                      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" />
                      </svg>
                      <span>Reactivar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item)}
                      title="Desactivar producto"
                      aria-label={`Desactivar ${item.Nombre}`}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-bold text-rose-700 active:scale-95 cursor-pointer"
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
      )}
    </div>
  );
}
