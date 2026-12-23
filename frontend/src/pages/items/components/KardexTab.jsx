import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, History, Package, RefreshCw, Search, X } from "lucide-react";
import { formatFechaHoraCorta } from "../../../utils/formato";
import { normalizarTextoBusqueda } from "../../../utils/codigoBarras";
import { describirMovimientoInventario } from "../utils/movimientosInventario";

const MAX_SUGERENCIAS = 8;

export default function KardexTab({
  items = [],
  selectedItem = null,
  onSelectItem,
  onClearItem,
  movimientos,
  movsLoading,
  movsError,
  loadMovimientos,
}) {
  const [busqueda, setBusqueda] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(0);
  const buscadorRef = useRef(null);

  useEffect(() => {
    const handleClickAfuera = (e) => {
      if (buscadorRef.current && !buscadorRef.current.contains(e.target)) {
        setAbierto(false);
      }
    };
    document.addEventListener("mousedown", handleClickAfuera);
    return () => document.removeEventListener("mousedown", handleClickAfuera);
  }, []);

  const sugerencias = useMemo(() => {
    const termino = normalizarTextoBusqueda(busqueda);
    if (!termino) return [];
    const tokens = termino.split(/\s+/).filter(Boolean);
    const esNumerico = /^\d+$/.test(termino);

    const coincidencias = [];
    for (const it of items) {
      if (!it || it.EsServicio) continue;
      const id = it.IdItem ?? it.id_item;
      const idStr = String(id ?? "");
      const nombreNorm = normalizarTextoBusqueda(it.Nombre);
      const codigoNorm = normalizarTextoBusqueda(it.CodigoBarras ?? it.codigo_barras);

      const matchIdExacto = idStr === termino;
      const matchCodigoExacto = Boolean(codigoNorm) && codigoNorm === termino;
      const matchCodigo = Boolean(codigoNorm) && codigoNorm.includes(termino);
      const matchNombre = tokens.every((t) => nombreNorm.includes(t));
      const matchIdParcial = esNumerico && idStr.includes(termino);

      if (matchIdExacto || matchCodigoExacto || matchCodigo || matchNombre || matchIdParcial) {
        let prioridad = 3;
        if (matchIdExacto || matchCodigoExacto) prioridad = 0;
        else if (it.Activo !== false && nombreNorm.startsWith(termino)) prioridad = 1;
        else if (it.Activo !== false) prioridad = 2;

        coincidencias.push({ item: it, prioridad });
      }
    }

    coincidencias.sort((a, b) => {
      if (a.prioridad !== b.prioridad) return a.prioridad - b.prioridad;
      return String(a.item.Nombre ?? "").localeCompare(String(b.item.Nombre ?? ""), "es");
    });

    return coincidencias.slice(0, MAX_SUGERENCIAS).map((c) => c.item);
  }, [items, busqueda]);

  const indiceSeguro =
    sugerencias.length === 0 ? -1 : Math.min(Math.max(indiceActivo, 0), sugerencias.length - 1);

  const seleccionarProducto = (item) => {
    onSelectItem?.(item);
    setBusqueda("");
    setAbierto(false);
    setIndiceActivo(0);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      if (sugerencias.length === 0) return;
      e.preventDefault();
      setAbierto(true);
      setIndiceActivo((prev) => (prev + 1) % sugerencias.length);
      return;
    }

    if (e.key === "ArrowUp") {
      if (sugerencias.length === 0) return;
      e.preventDefault();
      setAbierto(true);
      setIndiceActivo((prev) => (prev <= 0 ? sugerencias.length - 1 : prev - 1));
      return;
    }

    if (e.key === "Enter") {
      if (!abierto || sugerencias.length === 0) return;
      e.preventDefault();
      const elegido = sugerencias[indiceSeguro >= 0 ? indiceSeguro : 0];
      if (elegido) seleccionarProducto(elegido);
      return;
    }

    if (e.key === "Escape") {
      if (abierto) {
        e.preventDefault();
        setAbierto(false);
      } else if (busqueda) {
        e.preventDefault();
        setBusqueda("");
      }
    }
  };

  const mostrarLista = abierto && busqueda.trim().length > 0;
  const stockSeleccionado = selectedItem ? Number(selectedItem.StockActual ?? 0) : 0;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-black text-slate-800">Auditoría de Movimientos de Inventario</h2>
          <p className="text-xs text-slate-500 font-medium">
            Registro cronológico de entradas, salidas, ventas y ajustes manuales.
          </p>
        </div>
        <button
          type="button"
          onClick={loadMovimientos}
          disabled={movsLoading}
          className="flex w-fit items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-slate-600 ${movsLoading ? "animate-spin" : ""}`} />
          <span>{movsLoading ? "Actualizando..." : "Actualizar"}</span>
        </button>
      </div>

      {/* Buscador por producto + etiqueta del producto seleccionado */}
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div ref={buscadorRef} className="relative w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setAbierto(true);
              setIndiceActivo(0);
            }}
            onFocus={() => {
              if (busqueda.trim()) setAbierto(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Buscar producto…"
            aria-label="Buscar producto en el historial de movimientos"
            aria-expanded={mostrarLista}
            aria-autocomplete="list"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => {
                setBusqueda("");
                setAbierto(false);
                setIndiceActivo(0);
              }}
              aria-label="Limpiar búsqueda de producto"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {mostrarLista && (
            <div
              role="listbox"
              className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
            >
              {sugerencias.length === 0 ? (
                <div className="px-4 py-3 text-center text-xs font-semibold text-slate-400">
                  No se encontraron productos.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {sugerencias.map((it, idx) => {
                    const id = it.IdItem ?? it.id_item;
                    const codigo = String(it.CodigoBarras ?? it.codigo_barras ?? "").trim();
                    const activo = idx === indiceSeguro;
                    return (
                      <li key={id} role="option" aria-selected={activo}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseEnter={() => setIndiceActivo(idx)}
                          onClick={() => seleccionarProducto(it)}
                          className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                            activo ? "bg-blue-50 text-blue-950" : "hover:bg-slate-50 text-slate-800"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-bold">{it.Nombre}</span>
                              {it.Activo === false && (
                                <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-black text-rose-700">
                                  Inactivo
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-medium">
                              <span>#{id}</span>
                              {codigo && <span className="font-mono">{codigo}</span>}
                              {it.CodigoUbicacion && <span>Ubic: {it.CodigoUbicacion}</span>}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            {Number(it.StockActual ?? 0)} pzs
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {selectedItem && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <Package className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-black text-slate-900 break-words">
                    {selectedItem.Nombre}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    #{selectedItem.IdItem ?? selectedItem.id_item}
                  </span>
                  {selectedItem.Activo === false && (
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-black text-rose-700">
                      Inactivo
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-blue-800">
                  Existencias actuales: {stockSeleccionado} {stockSeleccionado === 1 ? "pieza" : "piezas"}
                  {selectedItem.CodigoUbicacion ? ` · Ubicación: ${selectedItem.CodigoUbicacion}` : ""}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClearItem}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-extrabold text-blue-700 shadow-2xs hover:bg-blue-100/70 active:scale-95 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Ver todos</span>
            </button>
          </div>
        )}
      </div>

      {/* Tabla de movimientos */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3 pl-3 pr-2 xl:pl-5 xl:pr-3 whitespace-nowrap">Fecha</th>
                <th className="px-2 py-3 xl:px-3">Producto</th>
                <th className="px-2 py-3 xl:px-3 whitespace-nowrap">Tipo</th>
                <th className="px-2 py-3 xl:px-3 whitespace-nowrap">Cantidad</th>
                <th className="px-2 py-3 xl:px-3 whitespace-nowrap">Usuario</th>
                <th className="py-3 pl-2 pr-3 xl:pl-3 xl:pr-5">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {movsLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs font-semibold text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="h-5 w-5 animate-spin text-slate-400" />
                      <span>Cargando movimientos…</span>
                    </div>
                  </td>
                </tr>
              ) : movsError ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <AlertCircle className="h-6 w-6 text-rose-500" />
                      <p className="text-xs font-bold text-rose-700">{movsError}</p>
                      <button
                        type="button"
                        onClick={loadMovimientos}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-extrabold text-rose-700 hover:bg-rose-100 active:scale-95 cursor-pointer"
                      >
                        Reintentar
                      </button>
                    </div>
                  </td>
                </tr>
              ) : movimientos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-xs font-semibold text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <History className="h-6 w-6 text-slate-300" />
                      <span>
                        {selectedItem
                          ? "Este producto no tiene movimientos registrados."
                          : "No hay movimientos de inventario registrados recientemente."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                movimientos.map((m) => {
                  const info = describirMovimientoInventario(m);
                  const nombreProducto = m.nombre_item || `Item #${m.id_item}`;
                  const motivoTexto = m.comentario || "-";
                  return (
                    <tr key={m.id_movimiento} className="hover:bg-slate-50/60">
                      <td className="w-[1%] py-3 pl-3 pr-2 xl:pl-5 xl:pr-3 align-top text-slate-500 whitespace-nowrap">
                        {formatFechaHoraCorta(m.fecha)}
                      </td>
                      <td className="min-w-0 px-2 py-3 xl:px-3 align-top">
                        <span
                          title={nombreProducto}
                          className="block line-clamp-2 font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]"
                        >
                          {nombreProducto}
                        </span>
                      </td>
                      <td className="w-[1%] px-2 py-3 xl:px-3 align-top whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-black whitespace-nowrap ${info.claseEtiqueta}`}
                        >
                          {info.etiqueta}
                        </span>
                      </td>
                      <td className="w-[1%] px-2 py-3 xl:px-3 align-top font-black whitespace-nowrap">
                        <span className={info.claseCantidad}>{info.cantidadTexto}</span>
                      </td>
                      <td className="w-[1%] px-2 py-3 xl:px-3 align-top text-slate-500 [overflow-wrap:anywhere]">
                        {m.usuario || "Sistema"}
                      </td>
                      <td className="min-w-0 py-3 pl-2 pr-3 xl:pl-3 xl:pr-5 align-top">
                        <span
                          title={motivoTexto}
                          className="block line-clamp-2 font-normal leading-snug text-slate-600 [overflow-wrap:anywhere]"
                        >
                          {motivoTexto}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
