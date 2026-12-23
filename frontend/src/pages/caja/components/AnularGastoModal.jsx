import Ventana from "../../../components/common/Ventana";
import { formatMoney } from "../../../utils/formato";

export default function AnularGastoModal({
  gastoAccion,
  motivoAccion,
  setMotivoAccion,
  accionError,
  isAccionando,
  setGastoAccion,
  doAnularGasto,
}) {
  return (
    <Ventana
      etiqueta={`Anular gasto ${gastoAccion.id}`}
      onCerrar={() => setGastoAccion(null)}
      ocupado={isAccionando}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <h3 className="text-base font-black text-slate-800">
          ¿Anular Gasto #{gastoAccion.id}?
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Se restaurará el monto a la caja ({formatMoney(gastoAccion.monto)}).
        </p>

        <div className="my-4">
          <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
            <span>Motivo (opcional):</span>
            <input
              type="text"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              value={motivoAccion}
              onChange={(e) => setMotivoAccion(e.target.value)}
              disabled={isAccionando}
            />
          </label>
        </div>

        {accionError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-bold text-rose-700">
            {accionError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            data-cerrar-ventana
            disabled={isAccionando}
            className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={doAnularGasto}
            disabled={isAccionando}
            className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-black text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
          >
            {isAccionando ? "Anulando…" : "Anular Gasto"}
          </button>
        </div>
      </div>
    </Ventana>
  );
}
