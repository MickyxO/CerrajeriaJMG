import { useState } from "react";
import { X } from "lucide-react";
import Ventana from "../../../components/common/Ventana";
import { CLASE_CAMPO_AGENDA } from "../utils/agenda";

function normalizarMonto(valorStr) {
  const limpio = String(valorStr ?? "").trim();
  if (!limpio) return "";
  const num = Number(limpio);
  if (!Number.isFinite(num) || num <= 0) return limpio;
  return String(Math.round((num + Number.EPSILON) * 100) / 100);
}

export default function PrecioModal({ registro, onCerrar, onGuardar, onAvisar }) {
  const [montoStr, setMontoStr] = useState(() =>
    registro?.Monto !== null && registro?.Monto !== undefined ? String(registro.Monto) : ""
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const guardar = async (avisarDespues) => {
    if (guardando) return;

    const limpio = montoStr.trim();
    if (!limpio) {
      setError("Escribe el precio total.");
      return;
    }
    const num = Number(limpio);
    if (!Number.isFinite(num)) {
      setError("El precio debe ser un número válido.");
      return;
    }
    const redondeado = Math.round((num + Number.EPSILON) * 100) / 100;
    if (num <= 0 || redondeado <= 0) {
      setError("El precio debe ser mayor que 0.");
      return;
    }
    if (num > 9999999.99 || redondeado > 9999999.99) {
      setError("El precio no puede superar 9,999,999.99.");
      return;
    }

    setGuardando(true);
    setError("");
    try {
      const actualizado = await onGuardar(redondeado);
      onCerrar?.();
      if (avisarDespues && actualizado) {
        onAvisar?.(actualizado);
      }
    } catch (err) {
      setError(err?.message || "No se pudo guardar el precio.");
    } finally {
      setGuardando(false);
    }
  };

  const manejarSubmit = (e) => {
    e.preventDefault();
    guardar(true);
  };

  return (
    <Ventana
      etiqueta="Poner precio"
      onCerrar={onCerrar}
      ocupado={guardando}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-800">
            {registro?.Monto !== null && registro?.Monto !== undefined
              ? "Cambiar precio"
              : "Poner precio"}
          </h3>
          <button
            type="button"
            data-cerrar-ventana
            disabled={guardando}
            aria-label="Cerrar ventana"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mb-4 rounded-xl bg-slate-50 px-3.5 py-2.5">
          <p className="break-words text-sm font-extrabold text-slate-800">
            {registro?.Cliente}
          </p>
          <p className="mt-0.5 break-words text-sm text-slate-600">
            {registro?.Asunto}
          </p>
        </div>

        <form onSubmit={manejarSubmit} className="space-y-4">
          <label className="block space-y-1">
            <span className="block text-xs font-bold text-slate-700">Precio total</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              data-foco-inicial
              disabled={guardando}
              value={montoStr}
              onChange={(e) => {
                setMontoStr(e.target.value);
                if (error) setError("");
              }}
              onBlur={() => setMontoStr((v) => normalizarMonto(v))}
              className={CLASE_CAMPO_AGENDA}
            />
          </label>

          <div className="space-y-3">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
              <div className="flex items-center justify-between gap-2 sm:contents">
                <button
                  type="button"
                  data-cerrar-ventana
                  disabled={guardando}
                  className="min-h-[42px] rounded-xl px-4 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={guardando}
                  onClick={() => guardar(false)}
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  Solo guardar
                </button>
              </div>
              <button
                type="submit"
                disabled={guardando}
                className="w-full min-h-[42px] rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
              >
                {guardando ? "Guardando…" : "Guardar y avisar"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Ventana>
  );
}
