import Ventana from "../../../components/common/Ventana";
import { QUICK_EXPENSE_PRESETS } from "../utils/constantes";
import Select from "../../../components/common/Select";

export default function ModalGasto({
  setShowGastoModal,
  setGastoConcepto,
  setGastoMonto,
  handleSaveGasto,
  gastoConcepto,
  gastoMonto,
  gastoMetodo,
  setGastoMetodo,
  gastoError,
  isSavingGasto,
}) {
  return (
    <Ventana
      etiqueta="Gasto rápido"
      onCerrar={() => setShowGastoModal(false)}
      ocupado={isSavingGasto}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="flex w-full max-w-md flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-slate-800">Gasto Rápido de Caja Chica</h3>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer" aria-label="Cerrar"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Presets Rápidos */}
        <div className="mt-3 flex flex-col gap-1.5">
          <span className="text-xs font-bold text-slate-500">Gastos frecuentes (1 clic):</span>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_EXPENSE_PRESETS.map((preset) => (
              <button
                key={preset.concepto}
                type="button"
                onClick={() => {
                  setGastoConcepto(preset.concepto);
                  setGastoMonto(String(preset.monto));
                }}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-2 text-left text-xs font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-100 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  {preset.icon}
                  <span>{preset.concepto}</span>
                </span>
                <span className="rounded-md bg-white px-1.5 py-0.5 text-slate-800 shadow-xs">
                  ${preset.monto}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Formulario Manual */}
        <form onSubmit={handleSaveGasto} className="mt-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-bold text-slate-600">
            Concepto:
            <input
              type="text"
              placeholder="Ej. Garrafón de agua, thiner, comida..."
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
              value={gastoConcepto}
              onChange={(e) => setGastoConcepto(e.target.value)}
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-xs font-bold text-slate-600">
              Monto ($ MXN):
              <input
                type="number"
                step="any"
                placeholder="0.00"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                value={gastoMonto}
                onChange={(e) => setGastoMonto(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold text-slate-600">
              Método de Pago:
              <Select
                value={gastoMetodo}
                onChange={(e) => setGastoMetodo(e.target.value)}
                options={["Efectivo", "Tarjeta", "Transferencia"]}
              />
            </label>
          </div>

          {gastoError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-semibold text-rose-700">
              {gastoError}
            </div>
          )}

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              data-cerrar-ventana
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSavingGasto}
              className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {isSavingGasto ? "Guardando..." : "Registrar Gasto"}
            </button>
          </div>
        </form>
      </div>
    </Ventana>
  );
}
