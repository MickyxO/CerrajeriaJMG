import Ventana from "../../../components/common/Ventana";
import { formatMoney } from "../../../utils/formato";

export default function CerrarCajaModal({
  montoFinalFisico,
  setMontoFinalFisico,
  efectivoEnCaja,
  cerrarError,
  isClosing,
  setShowCerrarModal,
  handleCerrarCajaDefinitivo,
}) {
  return (
    <Ventana
      etiqueta="Corte y cierre de caja"
      onCerrar={() => setShowCerrarModal(false)}
      ocupado={isClosing}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M9 9h6v6H9z" />
            </svg>
          </div>
          <h3 className="text-lg font-black text-slate-800">Corte y Cierre de Caja</h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Ingresa el dinero físico que contaste en efectivo para cerrar el turno.
        </p>

        <div className="my-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-700">Efectivo Físico Contado ($):</span>
            <input
              type="number"
              inputMode="decimal"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-black text-slate-800 focus:border-blue-500 focus:outline-none"
              value={montoFinalFisico}
              onChange={(e) => setMontoFinalFisico(e.target.value)}
              placeholder="0.00"
            />
          </label>

          <div className="text-xs text-slate-600">
            <span>Según sistema (efectivo esperado): </span>
            <strong className="text-slate-800 font-extrabold">{formatMoney(efectivoEnCaja)}</strong>
            {String(montoFinalFisico ?? "").trim() !== "" && Number.isFinite(Number(montoFinalFisico)) && (
              <div className="mt-1">
                <span>Diferencia: </span>
                <strong
                  className={`font-black ${
                    Number(montoFinalFisico) - efectivoEnCaja >= 0
                      ? "text-emerald-700"
                      : "text-rose-700"
                  }`}
                >
                  {formatMoney(Number(montoFinalFisico) - efectivoEnCaja)}
                </strong>
              </div>
            )}
          </div>
        </div>

        {cerrarError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-bold text-rose-700">
            {cerrarError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            data-cerrar-ventana
            disabled={isClosing}
            className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleCerrarCajaDefinitivo}
            disabled={isClosing}
            className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-black text-white shadow-xs hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
          >
            {isClosing ? "Cerrando…" : "Confirmar Corte de Caja"}
          </button>
        </div>
      </div>
    </Ventana>
  );
}
