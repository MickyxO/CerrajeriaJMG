import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { MAX_CANTIDAD_COMPRA, normalizarCantidadTexto } from "../utils/compras";

export default function ControlCantidad({
  valor,
  nombre,
  disabled = false,
  onCambiar,
}) {
  // null cuando no se edita; cadena mientras el usuario escribe (permite quedar vacío)
  const [borrador, setBorrador] = useState(null);
  const valorMostrado = borrador !== null ? borrador : String(valor);

  const confirmarBorrador = (texto) => {
    const normalizado = normalizarCantidadTexto(texto, valor, MAX_CANTIDAD_COMPRA);
    setBorrador(null);
    if (normalizado !== valor) {
      onCambiar?.(normalizado);
    }
  };

  const valorBase =
    borrador !== null
      ? normalizarCantidadTexto(borrador, valor, MAX_CANTIDAD_COMPRA)
      : valor;

  const disminuir = () => {
    if (disabled || valorBase <= 1) return;
    setBorrador(null);
    onCambiar?.(valorBase - 1);
  };

  const aumentar = () => {
    if (disabled || valorBase >= MAX_CANTIDAD_COMPRA) return;
    setBorrador(null);
    onCambiar?.(valorBase + 1);
  };

  return (
    <div className="inline-flex shrink-0 items-center gap-1">
      <button
        type="button"
        disabled={disabled || valor <= 1}
        onClick={disminuir}
        aria-label={`Disminuir cantidad de ${nombre}`}
        className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>

      <input
        type="text"
        inputMode="numeric"
        disabled={disabled}
        value={valorMostrado}
        aria-label={`Cantidad de ${nombre}`}
        onFocus={(e) => {
          setBorrador(String(valor));
          e.currentTarget.select();
        }}
        onChange={(e) => {
          setBorrador(e.target.value);
        }}
        onBlur={(e) => {
          if (borrador !== null) {
            confirmarBorrador(e.target.value);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setBorrador(null);
            e.currentTarget.blur();
          }
        }}
        className="!h-10 w-14 !rounded-xl border border-slate-300 bg-white !px-1 text-center text-sm font-extrabold tabular-nums text-slate-800 shadow-none focus:border-blue-500 focus:outline-none disabled:opacity-50"
      />

      <button
        type="button"
        disabled={disabled || valor >= MAX_CANTIDAD_COMPRA}
        onClick={aumentar}
        aria-label={`Aumentar cantidad de ${nombre}`}
        className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
