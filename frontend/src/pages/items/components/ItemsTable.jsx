import { Copy, History, Wrench } from "lucide-react";
import { resolveImageUrl } from "../../../utils/image";
import ImagenMiniatura from "../../../components/common/ImagenMiniatura";
import { API_URL } from "../../../services/api";
import { formatMoney } from "../../../utils/formato";

export default function ItemsTable({ itemsFiltrados, isLoading, catMap, setZoomSrc, openCountModal, openMovimientosItem, openVincularRefaccionModal, openEditItemModal, openDuplicarItemModal, handleReactivarItem, handleDeleteItem, handleToggleAlertaStock }) {
  return (
    <div className="hidden lg:block overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-black uppercase tracking-wider text-slate-400">
            <th className="py-3.5 pl-6 pr-3">Producto / Servicio</th>
            <th className="px-3 py-3.5">Categoría</th>
            <th className="px-3 py-3.5">Ubicación (Rack / Cajón)</th>
            <th className="px-3 py-3.5">Precio Venta</th>
            <th className="px-3 py-3.5">Stock Físico</th>
            <th className="py-3.5 pl-3 pr-6 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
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
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-400">
                {esServicio ? (
                  <svg className="h-5 w-5 text-purple-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m21 2-2 2m-1.5 1.5L10 13l-4 4-2-2 4-4 7.5-7.5" /><circle cx="7.5" cy="16.5" r="3.5" />
                  </svg>
                )}
              </div>
            );

            return (
              <tr key={item.IdItem} className="hover:bg-slate-50/70 transition-colors">
                {/* PRODUCTO CON FOTO */}
                <td className="py-3.5 pl-6 pr-3">
                  <div className="flex items-center gap-3">
                    {imgUrl ? (
                      <ImagenMiniatura
                        url={rawImagen}
                        alt={item.Nombre}
                        loading="lazy"
                        onClick={() => setZoomSrc(imgUrl)}
                        title={usaCategoria ? "Imagen de la categoría (sin foto propia)" : undefined}
                        className={`h-11 w-11 shrink-0 rounded-2xl border p-0.5 object-cover cursor-zoom-in hover:scale-105 transition-transform ${usaCategoria ? "border-dashed border-slate-300 opacity-50 grayscale-[40%]" : "border-slate-200"}`}
                        placeholder={placeholderIcono}
                      />
                    ) : (
                      placeholderIcono
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="font-extrabold text-slate-900 text-sm">{item.Nombre}</strong>
                        {esServicio && (
                          <span className="rounded-md bg-purple-100 px-1.5 py-0.5 text-[10px] font-black text-purple-800">Servicio</span>
                        )}
                        {esServicio && item.IdItemRefaccion && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-black text-indigo-700" title={`Refacción que saldrá automáticamente al vender en POS (x${item.CantidadRefaccion || 1})`}>
                            <Wrench className="h-2.5 w-2.5" />
                            <span>Descuenta: {item.NombreRefaccionVinculada || `Refacción #${item.IdItemRefaccion}`} (x{item.CantidadRefaccion || 1})</span>
                          </span>
                        )}
                        {!item.Activo && (
                          <span className="rounded-md bg-rose-100 border border-rose-200 px-2 py-0.5 text-[10px] font-black text-rose-700">Inactivo</span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-medium">
                        {item.CompatibilidadMarca && <span>Marca: {item.CompatibilidadMarca}</span>}
                        {item.TipoChip && <span>Chip: {item.TipoChip}</span>}
                        {item.Frecuencia && <span>Freq: {item.Frecuencia}</span>}
                      </div>
                    </div>
                  </div>
                </td>

                {/* CATEGORÍA */}
                <td className="px-3 py-3.5">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">{catName}</span>
                </td>

                {/* COORDENADA / UBICACIÓN */}
                <td className="px-3 py-3.5">
                  {item.CodigoUbicacion ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-900 shadow-2xs">
                      <svg className="h-3.5 w-3.5 text-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
                      </svg>
                      <span>{item.CodigoUbicacion}</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400 italic">Sin coordenada</span>
                  )}
                </td>

                {/* PRECIO VENTA & COSTO */}
                <td className="px-3 py-3.5">
                  <div>
                    <strong className="text-sm font-black text-slate-900">{formatMoney(item.PrecioVenta)}</strong>
                    {Number(item.CostoReferencia) > 0 && (
                      <div className="text-[11px] font-semibold text-slate-400">Costo: {formatMoney(item.CostoReferencia)}</div>
                    )}
                  </div>
                </td>

                {/* STOCK FÍSICO */}
                <td className="px-3 py-3.5">
                  {esServicio ? (
                    item.IdItemRefaccion ? (
                      <div className="flex flex-col text-[11px]">
                        <span className="font-bold text-indigo-700">Refacción vinculada:</span>
                        <span className="text-slate-800 font-semibold truncate max-w-[140px]">{item.NombreRefaccionVinculada || `ID #${item.IdItemRefaccion}`}</span>
                        <span className="text-[10px] text-slate-500">
                          Stock disp: <b className="text-slate-800">{item.StockRefaccionVinculada ?? "-"}</b>
                          {item.UbicacionRefaccionVinculada ? ` [${item.UbicacionRefaccionVinculada}]` : ""}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] font-bold text-slate-400">Servicio (N/A)</span>
                    )
                  ) : !item.AlertaStock ? (
                    <div className="flex flex-col items-start gap-1">
                      <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 border border-slate-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        Sin control stock
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleAlertaStock(item)}
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                      >
                        + Activar control
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center justify-center rounded-xl px-2.5 py-1 text-xs font-black ${
                          isOut
                            ? "bg-rose-100 text-rose-900 border border-rose-200"
                            : isLow
                            ? "bg-amber-100 text-amber-900 border border-amber-200"
                            : "bg-emerald-100 text-emerald-900 border border-emerald-200"
                        }`}>
                          {stock} piezas
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] font-medium text-slate-400">
                        <span>Mínimo alerta: {min}</span>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => handleToggleAlertaStock(item)}
                          className="text-slate-400 hover:text-slate-600 hover:underline cursor-pointer"
                        >
                          Desactivar
                        </button>
                      </div>
                    </div>
                  )}
                </td>

                {/* ACCIONES */}
                <td className="py-3.5 pl-3 pr-6 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {!esServicio && item.Activo && item.AlertaStock && (
                      <button
                        type="button"
                        onClick={() => openCountModal(item)}
                        title="Contar o ajustar inventario físico"
                        className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-black text-blue-700 shadow-2xs hover:bg-blue-100 active:scale-95 cursor-pointer"
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="18" height="18" x="3" y="3" rx="2" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="12" y1="8" x2="12" y2="16" />
                        </svg>
                        <span>Contar Stock</span>
                      </button>
                    )}
                    {esServicio && item.Activo && (
                      <button
                        type="button"
                        onClick={() => openVincularRefaccionModal(item)}
                        title={item.IdItemRefaccion ? "Modificar refacción vinculada para POS" : "Vincular refacción física para salida en POS"}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black shadow-2xs active:scale-95 cursor-pointer ${
                          item.IdItemRefaccion
                            ? "border-purple-300 bg-purple-100 text-purple-900 hover:bg-purple-200"
                            : "border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100"
                        }`}
                      >
                        <Wrench className="h-3.5 w-3.5 text-purple-600" />
                        <span>{item.IdItemRefaccion ? `Refacción (x${item.CantidadRefaccion || 1})` : "+ Refacción"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditItemModal(item)}
                      title="Editar producto completo"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 cursor-pointer"
                    >
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                      </svg>
                      <span>Editar</span>
                    </button>
                    {!esServicio && (
                      <button
                        type="button"
                        onClick={() => openMovimientosItem(item)}
                        title={`Ver movimientos de ${item.Nombre}`}
                        aria-label={`Movimientos de ${item.Nombre}`}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 cursor-pointer"
                      >
                        <History className="h-4 w-4 text-slate-500" />
                      </button>
                    )}
                    {item.Activo && (
                      <button
                        type="button"
                        onClick={() => openDuplicarItemModal(item)}
                        title="Duplicar producto"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Duplicar</span>
                      </button>
                    )}
                    {!item.Activo ? (
                      <button
                        type="button"
                        onClick={() => handleReactivarItem(item)}
                        title="Reactivar producto / servicio"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-black text-emerald-700 shadow-2xs hover:bg-emerald-100 active:scale-95 cursor-pointer"
                      >
                        <svg className="h-3.5 w-3.5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" />
                        </svg>
                        <span>Reactivar</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item)}
                        title="Desactivar item"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 active:scale-95 cursor-pointer"
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}

          {itemsFiltrados.length === 0 && !isLoading && (
            <tr>
              <td colSpan={6} className="py-12 text-center text-xs font-semibold text-slate-400">
                No se encontraron productos o servicios con los filtros aplicados.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
