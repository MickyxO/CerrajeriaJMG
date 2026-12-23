import { useEffect, useRef, useState } from "react";
import { formatMoney } from "../../../utils/formato";

function parsearCantidadValida(texto) {
  const limpio = String(texto ?? "").trim();
  if (!/^\d+$/.test(limpio)) return null;
  const num = Number(limpio);
  if (!Number.isInteger(num) || num < 1 || num > 9999) return null;
  return num;
}

export default function TicketLinea({
  rowRef,
  editingPriceKey,
  line,
  lines,
  editingPriceVal,
  handleInlinePriceChange,
  handleSaveInlinePrice,
  setEditingPriceKey,
  setEditingPriceVal,
  handleRemoveLine,
  setLineNote,
  handleOpenVincularRefaccion,
  dec,
  inc,
  remove,
  setQty,
}) {
  const isEditingThisPrice = editingPriceKey === line.key;
  const isServiceLine = line.esServicio || line.key?.startsWith("SERVICE:");
  const linkedParts = lines.filter((l) => l.refaccionDeKey === line.key);

  const priceInputRef = useRef(null);
  const priceSkipBlurRef = useRef(false);

  const [qtyDraft, setQtyDraft] = useState(null);
  const qtyOriginalRef = useRef(null);
  const qtySkipBlurRef = useRef(false);
  const qtyJustFocusedRef = useRef(false);

  useEffect(() => {
    if (isEditingThisPrice && priceInputRef.current) {
      priceSkipBlurRef.current = false;
      priceInputRef.current.focus();
      priceInputRef.current.select();
    }
  }, [isEditingThisPrice]);

  const handleQtyFocus = (e) => {
    qtySkipBlurRef.current = false;
    qtyJustFocusedRef.current = true;
    qtyOriginalRef.current = line.cantidad;
    setQtyDraft(String(line.cantidad));
    e.target.select();
  };

  const handleQtyMouseUp = (e) => {
    if (qtyJustFocusedRef.current) {
      qtyJustFocusedRef.current = false;
      e.preventDefault();
    }
  };

  const handleQtyChange = (e) => {
    const val = e.target.value;
    setQtyDraft(val);
    const parsed = parsearCantidadValida(val);
    if (parsed !== null) {
      setQty(line.key, parsed);
    }
  };

  const handleQtyBlur = () => {
    qtyJustFocusedRef.current = false;
    if (qtySkipBlurRef.current) {
      qtySkipBlurRef.current = false;
      return;
    }
    const parsed = parsearCantidadValida(qtyDraft);
    if (parsed !== null) {
      setQty(line.key, parsed);
    } else if (qtyOriginalRef.current != null) {
      setQty(line.key, qtyOriginalRef.current);
    }
    setQtyDraft(null);
  };

  const handleQtyKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      qtySkipBlurRef.current = true;
      const parsed = parsearCantidadValida(qtyDraft);
      if (parsed !== null) {
        setQty(line.key, parsed);
      } else if (qtyOriginalRef.current != null) {
        setQty(line.key, qtyOriginalRef.current);
      }
      setQtyDraft(null);
      e.currentTarget.blur();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      qtySkipBlurRef.current = true;
      if (qtyOriginalRef.current != null) {
        setQty(line.key, qtyOriginalRef.current);
      }
      setQtyDraft(null);
      e.currentTarget.blur();
    }
  };

  return (
    <div
      ref={rowRef}
      className="flex flex-col gap-1.5 lg:gap-1 rounded-xl border border-slate-200/80 bg-slate-50/60 px-2.5 py-2 lg:py-1.5 transition-all"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <strong className="block truncate text-xs font-bold text-slate-800" title={line.nombre}>
            {line.nombre}
          </strong>
        </div>

        {/* Botón Eliminar Renglón */}
        <button
          type="button"
          onClick={() => handleRemoveLine(line.key)}
          className="flex -my-2 lg:my-0 h-11 w-11 lg:h-6 lg:w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          title="Quitar del ticket"
          aria-label="Quitar del ticket"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Campo de descripción / nombre del trabajo si es servicio */}
      {isServiceLine && (
        <div className="flex flex-col gap-2 rounded-xl border border-purple-200/90 bg-purple-50/70 p-2.5">
          <label className="flex items-center gap-1.5 text-[11px] font-bold text-purple-900">
            <svg className="h-3 w-3 text-purple-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span>Descripción / Trabajo realizado:</span>
          </label>
          <input
            type="text"
            className="w-full rounded-lg border border-purple-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 placeholder-purple-300 shadow-2xs focus:border-purple-600 focus:ring-2 focus:ring-purple-100 focus:outline-none"
            placeholder="Ej: Reparación chapa Honda Civic, apertura, cambio switch..."
            value={line.nota || ""}
            onChange={(e) => setLineNote(line.key, e.target.value)}
          />

          {/* Botón para vincular refacción física */}
          <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5">
            <button
              type="button"
              onClick={() => handleOpenVincularRefaccion(line)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-white px-2.5 py-1 text-[12px] font-bold text-purple-800 shadow-2xs hover:bg-purple-100/80 hover:border-purple-400 active:scale-95 cursor-pointer"
            >
              <svg className="h-3.5 w-3.5 text-purple-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
              <span>+ Vincular refacción (salida de stock)</span>
            </button>

            {linkedParts.length > 0 && (
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-black text-indigo-800">
                {linkedParts.length} {linkedParts.length === 1 ? "pieza vinculada" : "piezas vinculadas"}
              </span>
            )}
          </div>

          {/* Lista de Refacciones vinculadas a este servicio */}
          {linkedParts.length > 0 && (
            <div className="mt-1 flex flex-col gap-1.5 border-t border-purple-200/60 pt-2">
              <span className="text-[11px] font-extrabold text-indigo-950 uppercase tracking-wide">
                ↳ Piezas físicas descontadas de almacén:
              </span>
              {linkedParts.map((partLine) => (
                <div
                  key={partLine.key}
                  className="flex items-center justify-between rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 shadow-2xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <strong className="block truncate text-xs font-bold text-slate-800">
                        {partLine.nombre}
                      </strong>
                      {partLine.codigoUbicacion && (
                        <span className="rounded bg-amber-100 px-1 py-0.2 text-[11px] font-black text-amber-800 shrink-0">
                          {partLine.codigoUbicacion}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold">
                      <span className="text-emerald-700 font-bold">$0.00 (Incluido)</span>
                      <span>•</span>
                      <span>Descuenta stock al cobrar</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Cantidad de refacción */}
                    <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => dec(partLine.key)}
                        className="h-5 w-5 rounded bg-white font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-5 text-center font-bold text-slate-800">
                        {partLine.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => inc(partLine.key)}
                        className="h-5 w-5 rounded bg-white font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    {/* Quitar refacción vinculada */}
                    <button
                      type="button"
                      onClick={() => remove(partLine.key)}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                      title="Quitar refacción vinculada"
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Precio unitario editable, cantidad e importe en un mismo renglón */}
      <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1">
        <div className="flex items-center gap-1" title="Precio por unidad">
          {isEditingThisPrice ? (
            <div className="inline-flex h-8 items-center gap-1.5">
              <span className="text-sm font-black text-slate-700">$</span>
              <input
                ref={priceInputRef}
                type="number"
                step="any"
                min="0"
                onFocus={(e) => e.target.select()}
                className="h-8 w-24 rounded-xl border-2 border-blue-500 bg-white px-2.5 text-sm font-black text-blue-700 focus:outline-none shadow-xs"
                value={editingPriceVal}
                onChange={(e) => handleInlinePriceChange(line.key, e.target.value)}
                onBlur={() => {
                  if (priceSkipBlurRef.current) {
                    priceSkipBlurRef.current = false;
                    return;
                  }
                  handleSaveInlinePrice(line.key);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    priceSkipBlurRef.current = true;
                    e.currentTarget.blur();
                    handleSaveInlinePrice(line.key);
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    priceSkipBlurRef.current = true;
                    e.currentTarget.blur();
                    setEditingPriceKey(null);
                    setEditingPriceVal("");
                  }
                }}
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  priceSkipBlurRef.current = true;
                  handleSaveInlinePrice(line.key);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 active:scale-95 cursor-pointer shadow-xs"
                title="Confirmar precio"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingPriceKey(line.key);
                setEditingPriceVal(String(line.precio));
              }}
              className="group inline-flex h-11 lg:h-8 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/90 px-2 text-xs sm:text-sm font-black tabular-nums text-blue-700 shadow-2xs transition-all hover:bg-blue-100 hover:border-blue-400 active:scale-95 cursor-pointer"
              title="Toca para modificar el precio de este producto"
            >
              <span>{formatMoney(line.precio)}</span>
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-100/80 text-blue-600 group-hover:bg-blue-200 group-hover:text-blue-800 transition-colors">
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                </svg>
              </span>
            </button>
          )}
          <span className="text-[12px] font-semibold text-slate-500">c/u</span>
        </div>

        <div className="inline-flex items-center gap-0.5 lg:gap-1 rounded-xl border border-slate-300 bg-white p-0.5 shadow-xs">
          <button
            type="button"
            onClick={() => dec(line.key)}
            className="flex h-10 w-9 lg:h-7 lg:w-7 items-center justify-center rounded-lg bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
          >
            -
          </button>
          <input
            type="text"
            inputMode="numeric"
            data-pos-qty-input="true"
            aria-label={`Cantidad de ${line.nombre}`}
            className="w-8 lg:w-10 text-center text-xs font-bold text-slate-800 focus:outline-none"
            value={qtyDraft !== null ? qtyDraft : String(line.cantidad)}
            onFocus={handleQtyFocus}
            onMouseUp={handleQtyMouseUp}
            onChange={handleQtyChange}
            onBlur={handleQtyBlur}
            onKeyDown={handleQtyKeyDown}
          />
          <button
            type="button"
            onClick={() => inc(line.key)}
            className="flex h-10 w-9 lg:h-7 lg:w-7 items-center justify-center rounded-lg bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100 active:scale-95 cursor-pointer"
          >
            +
          </button>
        </div>

        <strong className="ml-auto text-sm font-black tabular-nums text-slate-900">
          {formatMoney(line.cantidad * line.precio)}
        </strong>
      </div>
    </div>
  );
}
